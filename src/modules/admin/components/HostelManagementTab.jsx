import React, { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert, ArrowRight } from 'lucide-react'
import Toast from './Toast'
import MapAddressPicker from './MapAddressPicker'
import { useSubscription } from '@/context/SubscriptionContext'
import { handlePlanLimitError } from '@/services/subscriptionService'

export default function HostelManagementTab({ hostels = [], onAddHostel = async () => { }, onDeleteHostel = async () => { } }) {
	const [name, setName] = useState('')
	const [address, setAddress] = useState('')
	const [coordinates, setCoordinates] = useState(null) // { lat, lng }
	const [showMapPicker, setShowMapPicker] = useState(false)
	const [isLoading, setIsLoading] = useState(false)
	const [locationLoading, setLocationLoading] = useState(false)
	const mapPickerRef = useRef(null)
	const [toast, setToast] = useState({ message: '', type: 'success' })
	const [unverifiedAlert, setUnverifiedAlert] = useState(false)
	const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, hostelId: null, hostelName: '' })
	const [deleteInput, setDeleteInput] = useState('')
	const [copyFeedback, setCopyFeedback] = useState(false)
	const [isDeleting, setIsDeleting] = useState(false)

	const { hasCapacity, requestUpgrade } = useSubscription()

	const handleSubmit = async (e) => {
		e.preventDefault()
		if (!name.trim() || !address.trim()) return

		// Plan pre-check: creating a hostel while already at the plan's hostel
		// cap opens the upgrade modal instead of submitting.
		if (!hasCapacity('hostels', hostels?.length ?? 0)) {
			return requestUpgrade('hostels')
		}

		setIsLoading(true)
		setUnverifiedAlert(false)
		try {
			const added = await onAddHostel(name.trim(), address.trim(), coordinates?.lat, coordinates?.lng)
			if (added) {
				setName('')
				setAddress('')
				setCoordinates(null)
				setToast({ message: 'Hostel added successfully!', type: 'success' })
			}
			setIsLoading(false)
		} catch (error) {
			if (handlePlanLimitError(error, requestUpgrade)) {
				setIsLoading(false)
				return
			}
			const errStr = error?.message || ''
			if (errStr.includes('UNVERIFIED_PHONE') || errStr.includes('mobile number is not verified') || errStr.includes('verify your mobile number')) {
				setUnverifiedAlert(true)
				setToast({ message: 'Primary mobile number is not verified. Please verify your mobile number first.', type: 'error' })
			} else {
				setToast({ message: error?.message || 'Failed to add hostel. Please try again.', type: 'error' })
			}
			setIsLoading(false)
		}
	}


	const handleDeleteClick = (id, hostelName) => {
		setDeleteConfirm({ isOpen: true, hostelId: id, hostelName })
	}

	const handleConfirmDelete = async () => {
		setIsDeleting(true)
		try {
			await onDeleteHostel(deleteConfirm.hostelId, deleteConfirm.hostelName)
			setToast({ message: `${deleteConfirm.hostelName} deleted successfully!`, type: 'success' })
			setDeleteConfirm({ isOpen: false, hostelId: null, hostelName: '' })
			setDeleteInput('')
			setIsDeleting(false)
		} catch (error) {
			setToast({ message: 'Failed to delete hostel. Please try again.', type: 'error' })
			setIsDeleting(false)
		}
	}

	const handleCancelDelete = () => {
		setDeleteConfirm({ isOpen: false, hostelId: null, hostelName: '' })
		setDeleteInput('')
	}

	const handleGetMyLocation = () => {
		if (mapPickerRef.current) {
			mapPickerRef.current.getCurrentLocation()
		}
	}

	const handleCopyHostelName = () => {
		navigator.clipboard.writeText(deleteConfirm.hostelName)
		setCopyFeedback(true)
		setTimeout(() => setCopyFeedback(false), 1500)
	}

	const isDeleteEnabled = deleteInput.trim() === deleteConfirm.hostelName

	return (
		<div>
			{/* Add New Hostel Section */}
			<div className="mb-10 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm transition-all duration-200">
				
				{/* Unverified Mobile Warning Banner with Redirection Link */}
				{unverifiedAlert && (
					<div className="mb-6 rounded-2xl border-2 border-red-200 bg-red-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-300">
						<div className="flex items-center gap-3">
							<div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
								<ShieldAlert size={20} />
							</div>
							<div>
								<h4 className="font-extrabold text-red-900 text-sm">Mobile Verification Required</h4>
								<p className="text-xs font-semibold text-red-700 mt-0.5">
									Your primary mobile number is not verified. Please verify your mobile number in your profile before adding a hostel property.
								</p>
							</div>
						</div>
						<Link 
							to="/admin/profile" 
							className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-all shadow-sm shrink-0 whitespace-nowrap flex items-center justify-center gap-1.5"
						>
							<span>Verify Mobile Now</span>
							<ArrowRight size={14} />
						</Link>
					</div>
				)}

				<div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

					<div>
						<h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">Add a New Hostel</h3>
						<p className="text-sm font-medium text-slate-500 mt-1">Create hostel profile with location and address mapping.</p>
					</div>
					<div className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 w-fit">
						<i className="fas fa-location-dot"></i>
						Location selection required
					</div>
				</div>

				<form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
					{/* Form Fields Row */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
						{/* Hostel Name Field */}
						<div>
							<label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-1.5 sm:mb-2">Hostel Name</label>
							<div className="relative group">
								<div className="absolute left-0 top-0 bottom-0 w-10 sm:w-12 bg-orange-500/15 rounded-l-lg flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors">
									<i className="fas fa-hotel text-sm sm:text-base"></i>
								</div>
								<input
									value={name}
									onChange={e => setName(e.target.value)}
									type="text"
									placeholder="Hostel name"
									className="w-full pl-12 sm:pl-14 pr-4 py-2.5 sm:py-3 rounded-lg bg-white text-sm sm:text-base text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all duration-200 group-hover:shadow-md group-hover:shadow-orange-500/10"
									style={{ border: '2px solid #94a3b8' }}
									required
								/>
							</div>
						</div>

						{/* Address Field */}
						<div>
							<div className="flex flex-col sm:flex-row sm:items-center justify-between mb-1.5 sm:mb-2 gap-1">
								<label className="text-xs sm:text-sm font-semibold text-slate-700">Address</label>
								<span className="text-[10px] sm:text-xs font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-100 flex items-center gap-1.5 animate-pulse">
									<i className="fas fa-hand-point-down"></i>
									Please select location from the map button below
								</span>
							</div>
							<div className="space-y-2">
								<div className="relative group">
									<div className="absolute left-0 top-0 bottom-0 w-10 sm:w-12 bg-slate-100 rounded-l-lg flex items-center justify-center text-slate-400 group-hover:bg-slate-200 transition-colors">
										<i className="fas fa-map-marker-alt text-sm sm:text-base"></i>
									</div>
									<input
										value={address}
										readOnly
										type="text"
										placeholder="Select location using map..."
										className="w-full pl-12 sm:pl-14 pr-4 py-2.5 sm:py-3 rounded-lg bg-slate-50/50 text-sm sm:text-base text-slate-600 placeholder:text-slate-400 cursor-not-allowed focus:outline-none transition-all"
										style={{ border: '2px solid #cbd5e1' }}
										required
									/>
								</div>
								<button
									type="button"
									onClick={() => setShowMapPicker(true)}
									className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border-2 border-orange-300 bg-orange-50 hover:bg-orange-100 hover:-translate-y-0.5 active:scale-[0.99] text-orange-700 text-xs sm:text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20 flex items-center justify-center gap-2"
								>
									<i className="fas fa-map"></i>
									<span>Pick Location on Map</span>
								</button>
							</div>
						</div>
					</div>

					{/* Submit Button with Loading State */}
					<div className="flex justify-end">
						<button
							type="submit"
							disabled={isLoading}
							className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600 hover:-translate-y-0.5 active:scale-[0.99] disabled:bg-orange-400 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-6 sm:px-8 rounded-xl shadow-sm transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25"
						>
							{isLoading ? (
								<>
									<i className="fas fa-spinner fa-spin text-sm sm:text-base"></i>
									<span className="text-sm sm:text-base">Adding...</span>
								</>
							) : (
								<>
									<i className="fas fa-plus text-sm sm:text-base"></i>
									<span className="text-sm sm:text-base">Add Hostel</span>
								</>
							)}
						</button>
					</div>
				</form>
			</div>

			{/* Existing Hostels Section */}
			<div className="border-t border-slate-200 pt-8">
				<div className="mb-6 flex items-center justify-between">
					<h4 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">Existing Hostels</h4>
					<span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-600">
						{hostels.length} hostel{hostels.length === 1 ? '' : 's'}
					</span>
				</div>

				{hostels.length === 0 ? (
					<div className="text-center py-12 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
						<i className="fas fa-inbox text-3xl mb-3 opacity-50"></i>
						<p className="font-medium">No hostels added yet.</p>
						<p className="text-sm mt-1">Create your first hostel using the form above.</p>
					</div>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						{hostels.map(h => (
							<div
								key={h.id}
								className="relative bg-white border border-slate-200 rounded-2xl sm:rounded-[2rem] p-4 sm:p-6 shadow-sm hover:shadow-xl hover:shadow-orange-500/10 hover:border-orange-300 hover:-translate-y-1 transition-all duration-300 group overflow-hidden"
							>
								{/* Decorative Background Element */}
								<div className="absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br from-orange-100/40 to-transparent rounded-bl-[3rem] sm:rounded-bl-[4rem] -z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

								<div className="relative z-10 flex flex-col h-full justify-between gap-3 sm:gap-4">
									<div className="flex items-start justify-between gap-2 sm:gap-4">
										{/* Details Section */}
										<div className="flex-1 min-w-0 flex flex-row items-start gap-3 sm:gap-4">
											{/* Icon */}
											<div className="flex-shrink-0">
												<div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-md shadow-orange-500/20 flex flex-col items-center justify-center text-white transform group-hover:scale-105 transition-transform duration-300">
													<i className="fas fa-building text-lg sm:text-xl"></i>
												</div>
											</div>

											{/* Text Info */}
											<div className="flex-1 min-w-0 pt-0 sm:pt-1">
												<div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
													<h5 className="text-lg sm:text-xl font-[900] text-slate-900 truncate tracking-tight max-w-full">{h.name}</h5>
													<span className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 border border-green-200 text-[9px] sm:text-[10px] font-bold text-green-700 uppercase tracking-wider">
														<span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
														Active
													</span>
												</div>
												<p className="text-xs sm:text-sm text-slate-500 font-medium leading-snug line-clamp-2 pr-2 sm:pr-6">
													<i className="fas fa-location-dot text-orange-400 mr-1.5"></i>
													{h.address}
												</p>
											</div>
										</div>

										{/* Delete Action */}
										<button
											onClick={() => handleDeleteClick(h.id, h.name)}
											className="flex-shrink-0 text-slate-300 hover:text-red-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/20 p-1.5 sm:p-2 rounded-xl hover:bg-red-50 transition-all duration-200"
											title="Delete Property"
										>
											<i className="fas fa-trash-alt text-base sm:text-lg"></i>
										</button>
									</div>

									{/* Bottom Section: View Details & Geo-Data */}
									<div className="mt-1 sm:mt-2 pt-3 sm:pt-4 border-t border-slate-100 flex flex-row items-center justify-between gap-2 sm:gap-3">
										<Link
											to={`/admin/hostel/${h.id}`}
											className="text-xs sm:text-sm font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1 group/btn"
										>
											View Complete Details
											<i className="fas fa-arrow-right text-[10px] sm:text-xs transform group-hover/btn:translate-x-1 transition-transform"></i>
										</Link>

										<div className="flex flex-row items-center justify-end gap-1 sm:gap-2">
											<div className="px-2 sm:px-2.5 py-1 sm:py-1.5 bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl flex items-center gap-1 text-[9px] sm:text-[10px] font-mono font-bold text-slate-600">
												<span className="text-slate-400">LAT</span>
												<span>{Number(h.lat).toFixed(5)}</span>
											</div>
											<div className="px-2 sm:px-2.5 py-1 sm:py-1.5 bg-slate-50 border border-slate-200 rounded-lg sm:rounded-xl flex items-center gap-1 text-[9px] sm:text-[10px] font-mono font-bold text-slate-600">
												<span className="text-slate-400">LNG</span>
												<span>{Number(h.lng).toFixed(5)}</span>
											</div>
										</div>
									</div>
								</div>
							</div>
						))}
					</div>
				)}
			</div>

			{/* Toast Notification */}
			<Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

			{/* Delete Confirmation Modal */}
			{deleteConfirm.isOpen && (
				<div className="fixed inset-0 bg-gray-900 bg-opacity-50 backdrop-blur-sm z-[100] flex items-center justify-center p-3 xs:p-4">
					<div className="bg-white rounded-2xl xs:rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden animate-in fade-in zoom-in duration-200">

						{/* Modal Body */}
						<div className="p-5 xs:p-6 space-y-4 xs:space-y-5 bg-white">

							{/* Icon and Title Header */}
							<div className="flex items-center space-x-3 xs:space-x-4">
								<div className="w-10 h-10 xs:w-12 xs:h-12 rounded-full bg-orange-600/20 flex items-center justify-center flex-shrink-0">
									<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-orange-700 xs:w-6 xs:h-6">
										<polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
										<line x1="12" x2="12" y1="8" y2="12" />
										<line x1="12" x2="12.01" y1="16" y2="16" />
									</svg>
								</div>
								<h2 className="text-lg xs:text-xl font-black text-gray-900 tracking-tight leading-tight">
									Confirm Deletion
								</h2>
							</div>

							{/* Instructions Text */}
							<div className="space-y-2">
								<p className="text-xs xs:text-sm text-gray-700 leading-relaxed font-semibold">
									To authorize deleting <span className="text-orange-600 font-extrabold underline underline-offset-2">{deleteConfirm.hostelName}</span>, type its name below:
								</p>
								<div className="text-[10px] xs:text-xs font-bold text-orange-800/60 uppercase tracking-widest px-3 py-1.5 bg-orange-100/50 rounded-lg inline-block">
									Irreversible Action
								</div>
							</div>

							{/* Item Name Display & Copy Button */}
							<div className="bg-white border-2 border-orange-200 p-2.5 xs:p-3 rounded-xl flex items-center justify-between transition duration-200 hover:border-orange-400 shadow-sm">
								<span className="font-mono text-[10px] xs:text-xs font-black text-orange-900 truncate pr-2">
									{deleteConfirm.hostelName}
								</span>
								<button
									onClick={handleCopyHostelName}
									className={`flex items-center space-x-1 p-1.5 xs:p-2 rounded-lg text-[9px] xs:text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20 shadow-sm whitespace-nowrap ${copyFeedback
										? 'bg-green-500 text-white'
										: 'bg-slate-100 text-slate-700 hover:bg-orange-500 hover:text-white'
										}`}
								>
									<i className={`fas ${copyFeedback ? 'fa-check' : 'fa-copy'}`}></i>
									<span>{copyFeedback ? 'Copied' : 'Copy'}</span>
								</button>
							</div>

							{/* Confirmation Input Field */}
							<input
								type="text"
								value={deleteInput}
								onChange={(e) => setDeleteInput(e.target.value)}
								placeholder="Paste name here..."
								className={`w-full px-4 py-3 border-2 rounded-xl text-xs xs:text-sm font-bold focus:ring-4 focus-visible:ring-4 transition-all duration-200 outline-none ${deleteInput.trim() === deleteConfirm.hostelName && deleteInput.trim() !== ''
									? 'border-green-600 bg-green-50 text-green-900 focus:ring-green-200'
									: 'border-slate-400 text-gray-700 placeholder:text-gray-400 focus:border-orange-600 focus:ring-orange-200'
									}`}
								style={{ border: '2px solid' }}
							/>

							{/* Action Buttons */}
							<div className="flex flex-row gap-2 xs:gap-3">
								<button
									onClick={handleCancelDelete}
									className="flex-1 px-3 xs:px-4 py-2.5 xs:py-3 border-2 border-slate-200 text-slate-700 text-xs xs:text-sm font-bold rounded-xl hover:bg-slate-50 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20"
								>
									Cancel
								</button>
								<button
									onClick={handleConfirmDelete}
									disabled={!isDeleteEnabled || isDeleting}
									className={`flex-[1.5] xs:flex-[2] font-bold text-xs xs:text-sm py-2.5 xs:py-3 rounded-xl flex items-center justify-center space-x-1.5 xs:space-x-2 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25 ${isDeleting
										? 'bg-orange-500 text-white cursor-wait opacity-75'
										: isDeleteEnabled
											? 'bg-orange-600 text-white hover:bg-orange-700 shadow-sm'
											: 'bg-slate-200 text-slate-400 cursor-not-allowed'
										}`}
								>
									{isDeleting ? (
										<>
											<i className="fas fa-spinner fa-spin text-xs"></i>
											<span>Deleting...</span>
										</>
									) : (
										<>
											<i className="fas fa-trash-alt text-xs"></i>
											<span>Delete Hostel</span>
										</>
									)}
								</button>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Map Address Picker Modal */}
			{showMapPicker && (
				<div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 xs:p-4 bg-black/50 backdrop-blur-sm">
					<div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[95vh] xs:max-h-[90vh] flex flex-col overflow-hidden">
						{/* Header - Sticky */}
						<div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-3 xs:px-6 py-3 xs:py-4 flex items-center justify-between gap-2">
							<h3 className="text-base xs:text-lg sm:text-xl font-bold text-slate-900">Pick Hostel Location</h3>
							<button
								onClick={handleGetMyLocation}
								disabled={locationLoading}
								className="flex items-center gap-2 px-3 xs:px-4 py-2 rounded-xl bg-slate-900 hover:bg-black hover:-translate-y-0.5 active:scale-[0.99] disabled:bg-slate-400 text-white font-bold text-xs xs:text-sm transition-all duration-200 flex-shrink-0 shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25"
							>
								{locationLoading ? (
									<>
										<i className="fas fa-spinner fa-spin text-sm"></i>
										<span className="hidden xs:inline">Fetching...</span>
									</>
								) : (
									<>
										<i className="fas fa-location-dot text-sm"></i>
										<span className="hidden xs:inline">My Location</span>
									</>
								)}
							</button>
						</div>

						{/* Content - Scrollable */}
						<div className="flex-1 overflow-y-auto p-3 xs:p-6">
							<MapAddressPicker
								ref={mapPickerRef}
								initialAddress={address}
								onLocationSelect={(location) => {
									setAddress(location.address)
									setCoordinates({ lat: location.lat, lng: location.lng })
								}}
							/>
						</div>

						{/* Footer - Sticky */}
						<div className="sticky bottom-0 z-20 bg-white border-t-2 border-slate-200 px-3 xs:px-6 py-3 xs:py-4 flex gap-2 xs:gap-3 shadow-lg">
							<button
								onClick={() => setShowMapPicker(false)}
								className="flex-1 px-3 xs:px-6 py-2 xs:py-3 rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-50 hover:-translate-y-0.5 active:scale-[0.99] text-slate-700 font-semibold text-xs xs:text-sm sm:text-base transition-all duration-200 shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20"
							>
								Cancel
							</button>
							<button
								onClick={() => setShowMapPicker(false)}
								className="flex-1 px-3 xs:px-6 py-2 xs:py-3 rounded-xl bg-orange-600 hover:bg-orange-700 hover:-translate-y-0.5 active:scale-[0.99] text-white font-semibold text-xs xs:text-sm sm:text-base transition-all duration-200 shadow-lg shadow-orange-500/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25"
							>
								Confirm Location
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	)
}
