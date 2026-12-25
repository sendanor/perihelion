"""Replay the delivery fixture in Wasmtime using the verified local game module."""

import hashlib
import json
import struct
import sys
from importlib.metadata import version
from pathlib import Path

import wasmtime


WORLD = 176
EVENT = struct.Struct("<Q I Q Q I I")
SAVE = 1024


def require(condition, message):
    if not condition:
        raise ValueError(message)


def replay(binary, case):
    # Keep compilation independent of host CPU count and worker limits.
    config = wasmtime.Config()
    config.parallel_compilation = False
    engine = wasmtime.Engine(config)
    module = wasmtime.Module(engine, binary)

    def fresh():
        store = wasmtime.Store(engine)
        game = wasmtime.Instance(store, module, []).exports(store)
        return store, game, game["memory"]

    store, game, memory = fresh()

    def word(offset):
        return int.from_bytes(memory.read(store, offset, offset + 4), "little")

    def history():
        end = WORLD + word(128) * EVENT.size
        require(end <= SAVE, "Event history overlaps save buffer")
        return memory.read(store, 0, end)

    game["init"](store, case["variant"])
    require(word(0) == word(4) == 0 and word(124) == case["variant"], "Bad initial state")
    commands = iter(case["inputs"])
    pending = next(commands, None)
    operations = []
    intervals = 0
    rate = 1
    remaining = 0
    step = game["step"]
    # Count host intervals independently of the JS scheduler. A post-tick
    # operation ends the interval even if it had unused simulation steps.
    for tick in range(1, case["terminal_tick"] + 1):
        if remaining == 0:
            intervals += 1
            remaining = rate
        while pending and pending["tick"] == tick:
            game["command"](store, pending["command"])
            pending = next(commands, None)
        step(store, 0)
        remaining -= 1
        require(word(0) == tick and word(4) == 0, f"Clock mismatch at {tick}")
        if tick == 30000:
            require(word(40) == 3 and word(56) == 5 and word(112) > tick, "Delivery not pending")
            before = history()
            size = game["save"](store)
            require(0 < size <= 1024, "Bad checkpoint length")
            checkpoint = memory.read(store, SAVE, SAVE + size)
            operations.append(dict(tick=tick, kind="save"))
            store, game, memory = fresh()
            memory.write(store, checkpoint, SAVE)
            require(game["restore"](store, size) == 1, "Restore rejected")
            require(history() == before, "Restore changed world or event history")
            step = game["step"]
            operations.append(dict(tick=tick, kind="reload"))
            remaining = 0
        elif tick in (60000, 90000):
            rate = 2 if tick == 60000 else 1
            operations.append(dict(tick=tick, kind="warp_on" if rate == 2 else "warp_off", factor=rate))
            remaining = 0
    require(pending is None, "Unapplied input")
    data = history()
    events = data[WORLD:]
    kinds, ticks = [], []
    for index, (when, priority, sequence, identity, kind, payload) in enumerate(EVENT.iter_unpack(events)):
        require((ticks[-1] if ticks else 0) <= when <= word(0), "Unordered event")
        require((priority, sequence, identity, payload) == (0, index, kind, 0), "Bad event encoding")
        kinds.append(kind)
        ticks.append(when)
    fields = ("engine", "simulation", "generator", "catalog", "math", "schema")
    return dict(
        seed=struct.unpack_from("<Q", data, 32)[0],
        versions={name: word(8 + 4 * i) for i, name in enumerate(fields)},
        operations=operations, terminal_tick=word(0), scheduled_intervals=intervals,
        outcome=dict(phase=word(40), port=word(44), cargo=word(52), stock=word(56),
                     consumed=word(60), pulse=word(116)),
        event_kinds=kinds, event_ticks=ticks,
        world_state_hash=hashlib.sha256(data[:WORLD]).hexdigest(),
        event_log_hash=hashlib.sha256(events).hexdigest(),
    )


if __name__ == "__main__":
    fixture = Path(__file__).parent / "fixtures" / "orbit-transfer-01.json"
    case = json.loads(fixture.read_bytes())
    binary = Path("build/game.wasm").read_bytes()
    require(hashlib.sha256(binary).hexdigest() == sys.argv[1], "Different game module")
    report = replay(binary, case)
    expected = {key: value for key, value in case.items() if key not in ("inputs", "variant")}
    require(report.keys() == expected.keys(), "Unexpected fixture fields")
    for name in expected:
        require(report[name] == expected[name], f"Wasmtime mismatch in {name}")
    print(json.dumps(dict(runtime="Wasmtime " + version("wasmtime"), **report)))
