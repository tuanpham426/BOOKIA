import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  canExtend,
  connectionScope,
  daysUntil,
  loanStatus,
  nextId,
  readerIssue,
} from "../src/domain/rules.mjs";

const today = "2026-10-22";
const reader = {
  status: "ACTIVE",
  cardExpiryDate: today,
  currentBorrowed: 4,
  maxBorrowLimit: 5,
};

test("Calendar dates cross month, year, and leap-day boundaries", () => {
  assert.equal(addDays("2026-12-28", 7), "2027-01-04");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addDays("2028-02-29", 1), "2028-03-01");
  assert.equal(daysUntil("2026-10-21", today), -1);
  assert.equal(daysUntil(today, today), 0);
});

test("A loan becomes overdue the day after its due date, while a returned loan stays returned", () => {
  assert.equal(
    loanStatus({ status: "BORROWED", dueDate: today }, today),
    "BORROWED",
  );
  assert.equal(
    loanStatus({ status: "EXTENDED", dueDate: "2026-10-21" }, today),
    "OVERDUE",
  );
  assert.equal(
    loanStatus({ status: "RETURNED", dueDate: "2026-09-01" }, today),
    "RETURNED",
  );
  assert.equal(canExtend({ status: "BORROWED", dueDate: today }, today), true);
  assert.equal(
    canExtend({ status: "BORROWED", dueDate: "2026-10-21" }, today),
    false,
  );
  assert.equal(
    canExtend({ status: "RETURNED", dueDate: "2026-11-01" }, today),
    false,
  );
});

test("Reader eligibility accounts for missing profile, suspension, card expiry, and current quota", () => {
  assert.match(readerIssue(undefined, today), /chưa có hồ sơ/);
  assert.match(
    readerIssue({ ...reader, status: "SUSPENDED" }, today),
    /tạm khóa/,
  );
  assert.match(
    readerIssue({ ...reader, cardExpiryDate: "2026-10-21" }, today),
    /hết hạn/,
  );
  assert.match(
    readerIssue({ ...reader, currentBorrowed: 5 }, today),
    /hạn mức/,
  );
  assert.equal(readerIssue(reader, today), "");
});

test("Changing any service URL changes the query and favorites scope", () => {
  const connection = {
    id: "lab",
    url: "https://books.test",
    authUrl: "https://auth.test",
    readerUrl: "https://readers.test",
    borrowUrl: "https://borrows.test",
  };
  for (const key of Object.keys(connection)) {
    assert.notEqual(
      connectionScope(connection),
      connectionScope({ ...connection, [key]: connection[key] + "/changed" }),
    );
  }
  assert.equal(connectionScope(undefined), "unconfigured");
});

test("Demo records use small unique numeric IDs even when the source is unsorted", () => {
  assert.equal(nextId([]), 1);
  assert.equal(nextId([{ id: 28 }, { id: 21 }, { id: 27 }]), 29);
});

test("Pending return disables extension even before the final returned status", () => {
  assert.equal(
    canExtend(
      { status: "BORROWED", workflow: "RETURNING", dueDate: "2026-11-01" },
      "2026-10-25",
    ),
    false,
  );
});

test("Request IDs support HTTP LAN contexts without crypto.randomUUID", async () => {
  const { newRequestId } = await import("../src/domain/rules.mjs");
  const id = newRequestId({
    getRandomValues(bytes) {
      bytes.fill(19);
      return bytes;
    },
  });
  assert.match(
    id,
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
});
