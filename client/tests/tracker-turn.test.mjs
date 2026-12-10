import assert from "node:assert/strict";
import { test } from "node:test";
import { createCharacter, createInitialTrackerDocument, reduceTrackerEvent } from "../src/store/tracker-domain";
import { getAdjacentTurn } from "../src/store/tracker-turn";

function character(id, properties = {}) {
    const base = createCharacter(id);
    return { ...base, properties: { ...base.properties, name: id, health: 10, maxHealth: 10, ...properties } };
}

function state(characters, currentCharacterId = "B", round = 3) {
    return { ...createInitialTrackerDocument().baseState, characters, currentCharacterId, round, hasEncounterStarted: true };
}

function hide(current, id) {
    const target = current.characters.find((item) => item.id === id);
    return reduceTrackerEvent(current, {
        id: "hide", timestamp: "2026-11-09T12:00:00Z", type: "character-updated",
        character: { ...target, properties: { ...target.properties, isInEncounter: false } },
    });
}

function expectTurn(current, direction, id, round) {
    const next = getAdjacentTurn(current, direction);
    assert.equal(next?.character.id, id);
    assert.equal(next?.round, round);
}

test("hiding the active creature preserves its position and advances to the next creature", () => {
    const hidden = hide(state([character("A"), character("B"), character("C")]), "B");
    assert.equal(hidden.currentCharacterId, "B");
    expectTurn(hidden, 1, "C", 3);
    expectTurn(hidden, -1, "A", 3);
});

test("hiding the last creature advances the round when Next wraps", () => {
    const hidden = hide(state([character("A"), character("B")]), "B");
    expectTurn(hidden, 1, "A", 4);
});

test("navigation skips hidden and defeated NPCs, while downed players still get turns", () => {
    const current = state([
        character("A"), character("B"), character("hidden", { isInEncounter: false }),
        character("dead", { health: 0 }), character("player", { health: 0, isPlayerCharacter: true }),
    ]);
    expectTurn(current, 1, "player", 3);
});

test("Previous wraps at the start and cannot go before round one", () => {
    const hidden = hide(state([character("A"), character("B"), character("C")], "A"), "A");
    expectTurn(hidden, -1, "C", 2);
    assert.equal(getAdjacentTurn({ ...hidden, round: 1 }, -1), undefined);
});

test("navigation does nothing when no character can take a turn", () => {
    const hidden = hide(state([character("B")]), "B");
    assert.equal(getAdjacentTurn(hidden, 1), undefined);
    assert.equal(getAdjacentTurn(hidden, -1), undefined);
});

test("a missing active character falls back to the first or last eligible creature", () => {
    const current = state([character("hidden", { isInEncounter: false }), character("A"), character("C")], undefined);
    expectTurn(current, 1, "A", 3);
    expectTurn(current, -1, "C", 3);
});

test("a sole eligible creature starts its next round", () => {
    expectTurn(state([character("B"), character("hidden", { isInEncounter: false })]), 1, "B", 4);
});
