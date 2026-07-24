
// Initializes a particle animation on the provided canvas element.
// Returns a cleanup function that stops animation and removes event listeners.
export default function createParticleAnimation(canvas) {
	if (!canvas) return () => {}
	const ctx = canvas.getContext('2d')
	let particles = []
	const mouse = { x: null, y: null }

	function resizeCanvas() {
		canvas.width = window.innerWidth
		canvas.height = window.innerHeight
	}
	resizeCanvas()

	function onResize() {
		resizeCanvas()
		initParticles()
	}

	function onMouseMove(e) {
		mouse.x = e.clientX
		mouse.y = e.clientY
	}

	window.addEventListener('resize', onResize)
	window.addEventListener('mousemove', onMouseMove)

	class Particle {
		constructor() {
			this.x = Math.random() * canvas.width
			this.y = Math.random() * canvas.height
			this.size = Math.random() * 2 + 1
			this.speedX = Math.random() * 2 - 1
			this.speedY = Math.random() * 2 - 1
			this.color = '#64ffda'
		}
		update() {
			if (this.x > canvas.width || this.x < 0) this.speedX *= -1
			if (this.y > canvas.height || this.y < 0) this.speedY *= -1
			this.x += this.speedX
			this.y += this.speedY
		}
		draw() {
			ctx.fillStyle = this.color
			ctx.beginPath()
			ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2)
			ctx.fill()
		}
	}

	function initParticles() {
		particles = []
		let numberOfParticles = Math.max(40, Math.floor((canvas.height * canvas.width) / 9000))
		for (let i = 0; i < numberOfParticles; i++) {
			particles.push(new Particle())
		}
	}
	initParticles()

	function connectParticles() {
		for (let a = 0; a < particles.length; a++) {
			for (let b = a; b < particles.length; b++) {
				const dx = particles[a].x - particles[b].x
				const dy = particles[a].y - particles[b].y
				const distance = Math.sqrt(dx * dx + dy * dy)
				if (distance < 100) {
					const opacityValue = 1 - (distance / 100)
					ctx.strokeStyle = `rgba(100, 255, 218, ${opacityValue})`
					ctx.lineWidth = 1
					ctx.beginPath()
					ctx.moveTo(particles[a].x, particles[a].y)
					ctx.lineTo(particles[b].x, particles[b].y)
					ctx.stroke()
				}
			}
		}
	}

	let raf = null
	function animate() {
		ctx.clearRect(0, 0, canvas.width, canvas.height)
		for (let i = 0; i < particles.length; i++) {
			particles[i].update()
			particles[i].draw()
		}
		connectParticles()
		raf = requestAnimationFrame(animate)
	}
	animate()

	// cleanup function for the animation
	return function destroy() {
		if (raf) cancelAnimationFrame(raf)
		window.removeEventListener('resize', onResize)
		window.removeEventListener('mousemove', onMouseMove)
	}
}
