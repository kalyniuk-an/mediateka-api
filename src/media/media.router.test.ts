import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  describe("sort by rating", () => {
    // Created oldest to newest. C0 is completed without a rating.
    beforeEach(async () => {
      const items = [
        { title: "P", type: "book", status: "planned" },
        { title: "C3a", type: "book", status: "completed", rating: 3 },
        { title: "C0", type: "book", status: "completed" },
        { title: "C5", type: "book", status: "completed", rating: 5 },
        { title: "I", type: "book", status: "in_progress" },
        { title: "C3b", type: "book", status: "completed", rating: 3 },
      ];
      for (const item of items) {
        await agent.post("/media").send(item);
      }
    });

    it.each([
      ["rating_desc", ["C5", "C3b", "C3a", "I", "C0", "P"]],
      ["rating_asc", ["C3b", "C3a", "C5", "I", "C0", "P"]],
    ])(
      "sorts by %s, unrated items last, ties newest first",
      async (sort, titles) => {
        const res = await agent.get(`/media?sort=${sort}`);

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
          items: titles.map((title) => ({ title })),
        });
      },
    );

    it("sorts together with the status filter and pages", async () => {
      const query = "sort=rating_desc&status=completed&perPage=2";

      const first = await agent.get(`/media?${query}&page=1`);
      const second = await agent.get(`/media?${query}&page=2`);

      expect(first.body).toMatchObject({
        items: [{ title: "C5" }, { title: "C3b" }],
      });
      expect(second.body).toMatchObject({
        items: [{ title: "C3a" }, { title: "C0" }],
        page: 2,
        perPage: 2,
        totalItems: 4,
        totalPages: 2,
      });
    });

    it.each([
      "sort=RATING_DESC",
      "sort=title",
      "sort=",
      "sort=rating_desc&sort=rating_desc",
    ])("rejects %s", async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.sort");
    });
  });

  describe("filter by type", () => {
    // Created oldest to newest.
    beforeEach(async () => {
      const items = [
        { title: "Dune", type: "book", status: "completed", rating: 5 },
        { title: "Neuromancer", type: "book", status: "completed", rating: 3 },
        { title: "Solaris", type: "book", status: "planned" },
        { title: "Hades", type: "game", status: "completed", rating: 4 },
        { title: "Alien", type: "movie", status: "planned" },
      ];
      for (const item of items) {
        await agent.post("/media").send(item);
      }
    });

    it("returns only items of the type, newest first", async () => {
      const res = await agent.get("/media?type=book");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: [
          { title: "Solaris" },
          { title: "Neuromancer" },
          { title: "Dune" },
        ],
        totalItems: 3,
      });
    });

    it("filters together with the status filter", async () => {
      const res = await agent.get("/media?type=book&status=completed");

      expect(res.body).toMatchObject({
        items: [{ title: "Neuromancer" }, { title: "Dune" }],
        totalItems: 2,
      });
    });

    it("filters together with sort and pages", async () => {
      const query = "type=book&sort=rating_desc&perPage=2";

      const first = await agent.get(`/media?${query}&page=1`);
      const second = await agent.get(`/media?${query}&page=2`);

      expect(first.body).toMatchObject({
        items: [{ title: "Dune" }, { title: "Neuromancer" }],
      });
      expect(second.body).toMatchObject({
        items: [{ title: "Solaris" }],
        page: 2,
        perPage: 2,
        totalItems: 3,
        totalPages: 2,
      });
    });

    it("returns an empty page for a type without items", async () => {
      const res = await agent.get("/media?type=series");

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        items: [],
        page: 1,
        perPage: 20,
        totalItems: 0,
        totalPages: 0,
      });
    });

    it.each([
      "type=Book",
      "type=podcast",
      "type=",
      "type=book&type=book",
      "type=book&type=movie",
    ])("rejects %s", async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.type");
    });
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("sorts only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media?sort=rating_desc");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("filters only the user's own items", async () => {
    await agent.post("/media").send({ title: "Celeste", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Celeste" }],
      totalItems: 1,
    });
  });
});
