export class Heartbeat {
	private timeoutMs: number
	private probe: () => void
	private onChange: (alive: boolean) => void
	private now: () => number
	private lastAnswer = 0
	private alive = false
	private timer: ReturnType<typeof setInterval> | null = null

	constructor(timeoutMs: number, probe: () => void, onChange: (alive: boolean) => void, now: () => number = Date.now) {
		this.timeoutMs = timeoutMs
		this.probe = probe
		this.onChange = onChange
		this.now = now
	}

	start(intervalMs: number) {
		this.stop()
		this.lastAnswer = this.now()
		this.alive = true
		this.onChange(true)
		this.timer = setInterval(() => this.tick(), intervalMs)
	}

	stop() {
		if (!this.timer) return
		clearInterval(this.timer)
		this.timer = null
	}

	answered() {
		this.lastAnswer = this.now()
		if (this.alive || !this.timer) return
		this.alive = true
		this.onChange(true)
	}

	tick() {
		this.check()
		this.probe()
	}

	private check() {
		if (!this.alive) return
		if (this.now() - this.lastAnswer < this.timeoutMs) return
		this.alive = false
		this.onChange(false)
	}
}
