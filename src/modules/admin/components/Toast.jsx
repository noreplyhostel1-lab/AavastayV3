import React, { useState, useEffect } from 'react'

export default function Toast({ message = '', type = 'success', duration = 3000, onClose = () => { } }) {
	const [isVisible, setIsVisible] = useState(!!message)

	useEffect(() => {
		if (message) {
			setIsVisible(true)
			const timer = setTimeout(() => {
				setIsVisible(false)
				onClose()
			}, duration)
			return () => clearTimeout(timer)
		}
	}, [message, duration, onClose])
	
	if (!isVisible) return null

	// Color configurations
	const colorConfig = {
		success: {
			bg: 'bg-gradient-to-r from-green-500 to-emerald-500',
			bgLight: 'bg-green-50',
			border: 'border-green-200',
			icon: 'text-green-600',
			textDark: 'text-green-900',
			badge: 'bg-green-600',
			icon_class: 'fa-check-circle'
		},
		error: {
			bg: 'bg-gradient-to-r from-red-500 to-rose-500',
			bgLight: 'bg-red-50',
			border: 'border-red-200',
			icon: 'text-red-600',
			textDark: 'text-red-900',
			badge: 'bg-red-600',
			icon_class: 'fa-exclamation-circle'
		},
		warning: {
			bg: 'bg-gradient-to-r from-amber-500 to-orange-500',
			bgLight: 'bg-amber-50',
			border: 'border-amber-200',
			icon: 'text-amber-600',
			textDark: 'text-amber-900',
			badge: 'bg-amber-600',
			icon_class: 'fa-exclamation-triangle'
		},
		info: {
			bg: 'bg-gradient-to-r from-blue-500 to-cyan-500',
			bgLight: 'bg-blue-50',
			border: 'border-blue-200',
			icon: 'text-blue-600',
			textDark: 'text-blue-900',
			badge: 'bg-blue-600',
			icon_class: 'fa-info-circle'
		}
	}

	const config = colorConfig[type] || colorConfig.info

	return (
		<>
			<style>{`
				@keyframes slideInFromRight {
					from {
						opacity: 0;
						transform: translateX(300px);
					}
					to {
						opacity: 1;
						transform: translateX(0);
					}
				}
				@keyframes slideOutToRight {
					from {
						opacity: 1;
						transform: translateX(0);
					}
					to {
						opacity: 0;
						transform: translateX(300px);
					}
				}
				.toast-slide-in {
					animation: slideInFromRight 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
				}
				.toast-slide-out {
					animation: slideOutToRight 0.4s ease-in forwards;
				}
				@media (min-width: 640px) {
					@keyframes slideInFromRight {
						from {
							opacity: 0;
							transform: translateX(420px);
						}
						to {
							opacity: 1;
							transform: translateX(0);
						}
					}
					@keyframes slideOutToRight {
						from {
							opacity: 1;
							transform: translateX(0);
						}
						to {
							opacity: 0;
							transform: translateX(420px);
						}
					}
				}
			`}</style>
			<div className="fixed top-16 sm:top-20 right-4 sm:right-6 z-50 pointer-events-none">
				<div className="toast-slide-in pointer-events-auto">
					{/* Main Toast Container with modern design */}
					<div className={`${config.bgLight} border ${config.border} rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden backdrop-blur-sm max-w-xs sm:max-w-sm`}>
						{/* Top gradient bar */}
						<div className={`h-0.5 sm:h-1 ${config.bg}`}></div>

						{/* Content */}
						<div className="p-2 sm:p-3 flex items-center gap-2 sm:gap-3">
							{/* Icon Circle */}
							<div className={`flex-shrink-0 h-8 w-8 sm:h-10 sm:w-10 rounded-full ${config.badge} flex items-center justify-center shadow-lg`}>
								<i className={`fas ${config.icon_class} text-white text-xs sm:text-base`}></i>
							</div>

							{/* Message */}
							<div className="flex-1 min-w-0">
								<p className={`text-xs sm:text-sm font-semibold ${config.textDark} leading-snug`}>
									{message}
								</p>
							</div>

							{/* Close Button */}
							<button
								onClick={() => {
									setIsVisible(false)
									onClose()
								}}
								className={`flex-shrink-0 ${config.icon} hover:opacity-60 transition-all duration-200 p-0.5 sm:p-1 hover:bg-white/30 rounded-full`}
								aria-label="Close notification"
							>
								<i className="fas fa-times text-xs sm:text-base"></i>
							</button>
						</div>

						{/* Progress bar at bottom */}
						<div className="h-0.5 sm:h-1 bg-slate-200/30">
							<div className={`h-full ${config.bg}`} style={{ animation: `0s linear forwards` }}></div>
						</div>
					</div>
				</div>
			</div>
		</>
	)
}
