import type { Character, TrackerState } from "./tracker-domain";

export function getAdjacentTurn(state: TrackerState, direction: -1 | 1) {
    // Hidden characters still anchor the current position, but cannot take a turn.
    const characters = state.characters.filter((character) => character.properties.name.trim());
    const canTakeTurn = (character: Character) =>
        character.properties.isInEncounter !== false &&
        (character.properties.isPlayerCharacter ||
            !(character.properties.maxHealth > 0 && character.properties.health <= 0));
    if (!characters.some(canTakeTurn)) return;

    const index = characters.findIndex((character) => character.id === state.currentCharacterId);
    if (index < 0) {
        const character = direction === 1
            ? characters.find(canTakeTurn)
            : [...characters].reverse().find(canTakeTurn);
        return character ? { character, round: state.round } : undefined;
    }

    let nextIndex = index;
    let round = state.round;
    for (let attempts = 0; attempts < characters.length; attempts += 1) {
        nextIndex += direction;
        if (nextIndex >= characters.length) {
            nextIndex = 0;
            round += 1;
        } else if (nextIndex < 0) {
            if (round === 1) return;
            nextIndex = characters.length - 1;
            round -= 1;
        }
        if (canTakeTurn(characters[nextIndex])) {
            return { character: characters[nextIndex], round };
        }
    }
}
