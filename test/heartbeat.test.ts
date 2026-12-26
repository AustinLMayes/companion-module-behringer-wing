import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Heartbeat } from '../heartbeat.ts'

function harness() {
	const clock = { now: 0 }
	const changes: boolean[] = []
	let probes = 0
	const heartbeat = new Heartbeat(5000, () => probes++, (alive) => changes.push(alive), () => clock.now)
	return { clock, changes, heartbeat, probes: () => probes }
}

test('goes OK on start and probes every tick', (t) => {
	const { heartbeat, changes, probes } = harness()
	heartbeat.start(60 * 60 * 1000)
	t.after(() => heartbeat.stop())

	heartbeat.tick()
	heartbeat.tick()

	assert.deepEqual(changes, [true])
	assert.equal(probes(), 2)
})

test('fails once the desk is silent past the timeout', (t) => {
	const { heartbeat, changes, clock } = harness()
	heartbeat.start(60 * 60 * 1000)
	t.after(() => heartbeat.stop())

	clock.now = 4999
	heartbeat.tick()
	assert.deepEqual(changes, [true])

	clock.now = 5000
	heartbeat.tick()
	clock.now = 9000
	heartbeat.tick()
	assert.deepEqual(changes, [true, false])
})

test('answers keep it OK', (t) => {
	const { heartbeat, changes, clock } = harness()
	heartbeat.start(60 * 60 * 1000)
	t.after(() => heartbeat.stop())

	for (clock.now = 2000; clock.now <= 20000; clock.now += 2000) {
		heartbeat.answered()
		heartbeat.tick()
	}

	assert.deepEqual(changes, [true])
})

test('goes back to OK when the desk answers again', (t) => {
	const { heartbeat, changes, clock } = harness()
	heartbeat.start(60 * 60 * 1000)
	t.after(() => heartbeat.stop())

	clock.now = 6000
	heartbeat.tick()
	clock.now = 8000
	heartbeat.answered()
	heartbeat.answered()

	assert.deepEqual(changes, [true, false, true])
})

test('ignores answers while stopped', () => {
	const { heartbeat, changes, clock } = harness()
	heartbeat.start(60 * 60 * 1000)
	clock.now = 6000
	heartbeat.tick()
	heartbeat.stop()

	heartbeat.answered()

	assert.deepEqual(changes, [true, false])
})
