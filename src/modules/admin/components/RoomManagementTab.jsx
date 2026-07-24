import React, { useEffect, useRef, useState } from 'react'
import Toast from './Toast'

export default function RoomManagementTab({ hostels = [], onAddRoom = async () => { }, onDeleteRoom = async () => { }, onRefresh = async () => { } }) {
	const [hostelForRoom, setHostelForRoom] = useState('')
	const [floorForRoom, setFloorForRoom] = useState('')
	const [isLoading, setIsLoading] = useState(false)
	const [toast, setToast] = useState({ message: '', type: 'success' })
	const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, roomId: null, roomNumber: '', hostelName: '', floorName: '' })
	const [isDeleting, setIsDeleting] = useState(false)
	const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' })
	const deleteCancelBtnRef = useRef(null)
	const errorCloseBtnRef = useRef(null)

	useEffect(() => {
		if (deleteConfirm.isOpen) {
			deleteCancelBtnRef.current?.focus()
		}
	}, [deleteConfirm.isOpen])

	useEffect(() => {
		if (errorModal.isOpen) {
			errorCloseBtnRef.current?.focus()
		}
	}, [errorModal.isOpen])

	useEffect(() => {
		const onEsc = (e) => {
			if (e.key !== 'Escape') return
			if (deleteConfirm.isOpen && !isDeleting) {
				handleCancelDelete()
				return
			}
			if (errorModal.isOpen) {
				setErrorModal({ isOpen: false, message: '' })
			}
		}

		window.addEventListener('keydown', onEsc)
		return () => window.removeEventListener('keydown', onEsc)
	}, [deleteConfirm.isOpen, errorModal.isOpen, isDeleting])

	const handleSubmit = async (e) => {
		e.preventDefault()
		const form = new FormData(e.currentTarget)
		const number = String(form.get('room-number') || '').trim()
		const acType = String(form.get('room-ac-type') || 'Non-AC')
		const capacity = Number(form.get('room-seater') || 1)
		if (!hostelForRoom || !floorForRoom || !number) return

		setIsLoading(true)
		try {
			const success = await onAddRoom(hostelForRoom, floorForRoom, number, acType, capacity)

			// If we reached here without an error thrown from onAddRoom, proceed
			if (e.currentTarget && typeof e.currentTarget.reset === 'function') e.currentTarget.reset()
			setToast({ message: 'Room added successfully!', type: 'success' })
			setIsLoading(false)
			await onRefresh()
		} catch (error) {
			console.error('Room addition error detail:', error)
			const errorMessage = error.message || error.detail || String(error)

			if (errorMessage.includes('duplicate key') || errorMessage.includes('already exists') || error.code === '23505') {
				setErrorModal({
					isOpen: true,
					message: `Room ${number} already exists on this floor. Please use a unique room number.`
				})
				setToast({ message: `Room ${number} already exists!`, type: 'error' })
			} else {
				setToast({ message: 'Failed to add room. Please try again.', type: 'error' })
			}
			setIsLoading(false)
		}
	}

	const handleDeleteClick = (roomId, roomNumber) => {
		const hostel = hostels.find(h => String(h.id) === String(hostelForRoom))
		const floor = hostel?.floors?.find(f => String(f.id) === String(floorForRoom))
		setDeleteConfirm({
			isOpen: true,
			roomId,
			roomNumber,
			hostelName: hostel?.name || '',
			floorName: floor?.name || ''
		})
	}

	const handleConfirmDelete = async () => {
		setIsDeleting(true)
		try {
			await onDeleteRoom(hostelForRoom, floorForRoom, deleteConfirm.roomId, null, null, deleteConfirm.roomNumber)
			setToast({ message: `Room ${deleteConfirm.roomNumber} deleted successfully!`, type: 'success' })
			setDeleteConfirm({ isOpen: false, roomId: null, roomNumber: '', hostelName: '', floorName: '' })
			setIsDeleting(false)
			await onRefresh()
		} catch (error) {
			setIsDeleting(false)
			setDeleteConfirm({ isOpen: false, roomId: null, roomNumber: '', hostelName: '', floorName: '' })

			const errorMessage = error.message || error.detail || 'Unknown error'

			if (errorMessage.includes('foreign key constraint') || errorMessage.includes('violates foreign key')) {
				setErrorModal({
					isOpen: true,
					message: `Cannot delete Room ${deleteConfirm.roomNumber} because there are records associated with this room. Please remove all associated data first.`
				})
			} else if (errorMessage.includes('violates')) {
				setErrorModal({
					isOpen: true,
					message: `Cannot delete Room ${deleteConfirm.roomNumber} because it is in use. Please remove all associated records first.`
				})
			} else {
				setErrorModal({
					isOpen: true,
					message: `Failed to delete room: ${errorMessage}`
				})
			}
		}
	}

	const handleCancelDelete = () => {
		setDeleteConfirm({ isOpen: false, roomId: null, roomNumber: '', hostelName: '', floorName: '' })
	}

	const selectedHostel = hostels.find(h => String(h.id) === String(hostelForRoom)) || null
	const floors = selectedHostel?.floors || []
	const currentRooms = floors.find(f => String(f.id) === String(floorForRoom))?.rooms || []

	const seaterLabel = (n) => ({ 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four' }[n] || n)

	return (
		<div>
			{/* Add New Room Section */}
			<div className="mb-10 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm transition-all duration-200" role="region" aria-labelledby="room-form-title">
				<div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h3 id="room-form-title" className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">Add a New Room</h3>
						<p id="room-form-help" className="text-sm font-medium text-slate-600 mt-1">Choose hostel and floor, then create a room with type and capacity.</p>
					</div>
					<div className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 w-fit">
						<i className="fas fa-circle-info"></i>
						Room number must be unique per floor
					</div>
				</div>

				<form onSubmit={handleSubmit} className="space-y-6" aria-describedby="room-form-help">
					{/* Form Fields Grid */}
					<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 md:gap-5">
						{/* Hostel Select */}
						<div>
							<label htmlFor="room-hostel" className="block text-sm font-semibold text-slate-700 mb-2">Hostel</label>
							<div className="relative group">
								<div className="absolute left-0 top-0 bottom-0 w-12 bg-orange-500/15 rounded-l-lg flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors pointer-events-none z-10">
									<i className="fas fa-building"></i>
								</div>
								<select
									id="room-hostel"
									value={hostelForRoom}
									onChange={e => { setHostelForRoom(e.target.value); setFloorForRoom('') }}
									className="w-full pl-14 pr-4 py-3 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all group-hover:shadow-md group-hover:shadow-orange-500/10 appearance-none cursor-pointer font-medium"
									style={{ border: '2px solid #94a3b8' }}
									required
									aria-required="true"
								>
									<option value="">Select hostel</option>
									{hostels.map(h => <option key={h.id} value={h.id} className="text-slate-900">{h.name}</option>)}
								</select>
								<div className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center pointer-events-none text-slate-500">
									<i className="fas fa-chevron-down text-xs"></i>
								</div>
							</div>
						</div>

						{/* Floor Select */}
						<div>
							<label htmlFor="room-floor" className="block text-sm font-semibold text-slate-700 mb-2">Floor</label>
							<div className="relative group">
								<div className="absolute left-0 top-0 bottom-0 w-12 bg-orange-500/15 rounded-l-lg flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors pointer-events-none z-10">
									<i className="fas fa-layer-group"></i>
								</div>
								<select
									id="room-floor"
									value={floorForRoom}
									onChange={e => setFloorForRoom(e.target.value)}
									className="w-full pl-14 pr-4 py-3 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all group-hover:shadow-md group-hover:shadow-orange-500/10 appearance-none cursor-pointer font-medium disabled:cursor-not-allowed disabled:bg-slate-100"
									style={{ border: '2px solid #94a3b8' }}
									required
									disabled={!hostelForRoom}
									aria-required="true"
								>
									<option value="">Select floor</option>
									{floors.map(f => <option key={f.id} value={f.id} className="text-slate-900">{f.name}</option>)}
								</select>
								<div className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center pointer-events-none text-slate-500">
									<i className="fas fa-chevron-down text-xs"></i>
								</div>
							</div>
						</div>

						{/* Room Number */}
						<div>
							<label htmlFor="room-number" className="block text-sm font-semibold text-slate-700 mb-2">Room Number</label>
							<div className="relative group">
								<div className="absolute left-0 top-0 bottom-0 w-12 bg-orange-500/15 rounded-l-lg flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors">
									<i className="fas fa-door-open"></i>
								</div>
								<input
									id="room-number"
									name="room-number"
									type="number"
									min="1"
									inputMode="numeric"
									onKeyDown={(e) => {
										// Prevent characters like 'e', '+', '-', '.'
										if (['e', 'E', '+', '-', '.'].includes(e.key)) {
											e.preventDefault();
										}
									}}
									placeholder="e.g., 101"
									className="w-full pl-14 pr-4 py-3 rounded-lg bg-white text-slate-700 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all group-hover:shadow-md group-hover:shadow-orange-500/10 font-medium [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
									style={{ border: '2px solid #94a3b8' }}
									required
									aria-required="true"
								/>
							</div>
						</div>

						{/* Room Type */}
						<div>
							<label htmlFor="room-ac-type" className="block text-sm font-semibold text-slate-700 mb-2">Room Type</label>
							<div className="relative group">
								<div className="absolute left-0 top-0 bottom-0 w-12 bg-orange-500/15 rounded-l-lg flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors pointer-events-none z-10">
									<i className="fas fa-wind"></i>
								</div>
								<select
									id="room-ac-type"
									name="room-ac-type"
									defaultValue="Non-AC"
									className="w-full pl-14 pr-4 py-3 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all group-hover:shadow-md group-hover:shadow-orange-500/10 appearance-none cursor-pointer font-medium"
									style={{ border: '2px solid #94a3b8' }}
								>
									<option value="Non-AC" className="text-slate-900">Non-AC</option>
									<option value="AC" className="text-slate-900">AC</option>
								</select>
								<div className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center pointer-events-none text-slate-500">
									<i className="fas fa-chevron-down text-xs"></i>
								</div>
							</div>
						</div>

						{/* Capacity */}
						<div>
							<label htmlFor="room-seater" className="block text-sm font-semibold text-slate-700 mb-2">Capacity</label>
							<div className="relative group">
								<div className="absolute left-0 top-0 bottom-0 w-12 bg-orange-500/15 rounded-l-lg flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors pointer-events-none z-10">
									<i className="fas fa-users"></i>
								</div>
								<select
									id="room-seater"
									name="room-seater"
									defaultValue="1"
									className="w-full pl-14 pr-4 py-3 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all group-hover:shadow-md group-hover:shadow-orange-500/10 appearance-none cursor-pointer font-medium"
									style={{ border: '2px solid #94a3b8' }}
								>
									<option value="1" className="text-slate-900">One Seater</option>
									<option value="2" className="text-slate-900">Two Seater</option>
									<option value="3" className="text-slate-900">Three Seater</option>
									<option value="4" className="text-slate-900">Four Seater</option>
								</select>
								<div className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center pointer-events-none text-slate-500">
									<i className="fas fa-chevron-down text-xs"></i>
								</div>
							</div>
						</div>
					</div>

					{/* Submit Button */}
					<div className="flex justify-end pt-1">
						<button
							type="submit"
							disabled={isLoading}
							className="bg-orange-500 hover:bg-orange-600 hover:-translate-y-0.5 active:scale-[0.99] disabled:bg-orange-400 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-8 rounded-xl shadow-sm transition-all duration-200 flex items-center gap-2 disabled:opacity-80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/30"
							aria-busy={isLoading}
						>
							{isLoading ? (
								<>
									<i className="fas fa-spinner fa-spin"></i> Adding...
								</>
							) : (
								<>
									<i className="fas fa-plus"></i> Add Room
								</>
							)}
						</button>
					</div>
				</form>
			</div>

			{/* Rooms List Section */}
			{(hostelForRoom && floorForRoom) && (
				<div className="border-t border-slate-200 pt-8" role="region" aria-label="Rooms list">
					<div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
						<h4 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
							Rooms in {selectedHostel?.name} - {floors.find(f => String(f.id) === String(floorForRoom))?.name}
						</h4>
						<span className="inline-flex w-fit items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-600">
							{currentRooms.length} room{currentRooms.length === 1 ? '' : 's'}
						</span>
					</div>

					{currentRooms.length === 0 ? (
						<div className="text-center py-12 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
							<i className="fas fa-inbox text-3xl mb-3 opacity-50"></i>
							<p className="font-medium">No rooms added yet.</p>
							<p className="text-sm mt-1">Add your first room using the form above.</p>
						</div>
					) : (
						<div className={`${currentRooms.length > 4
							? 'lg:grid lg:grid-cols-3 lg:gap-5 md:max-h-none md:overflow-visible max-h-[600px] overflow-y-auto custom-scrollbar space-y-4 md:space-y-0'
							: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'
							}`}>
							{currentRooms.map(r => (
								<div
									key={r.id}
									className="group bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md hover:border-orange-300 hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex-shrink-0"
								>
									{/* Top accent bar */}
									<div className="h-1 bg-orange-500"></div>

									{/* Card Content */}
									<div className="p-6">
										{/* Room Number Header with Icon */}
										<div className="flex items-center justify-between mb-5">
											<div className="flex items-center gap-3 flex-1">
												<div className="h-12 w-12 rounded-xl bg-orange-500 flex items-center justify-center shadow-sm transition-all">
													<i className="fas fa-door-open text-white text-lg"></i>
												</div>
												<div>
													<p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Room</p>
													<h5 className="text-2xl font-bold text-slate-900">{r.number}</h5>
												</div>
											</div>
											<button
												onClick={() => handleDeleteClick(r.id, r.number)}
												type="button"
												className="flex-shrink-0 text-slate-500 hover:text-orange-700 hover:bg-orange-50 p-2.5 rounded-lg transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25"
												aria-label={`Delete room ${r.number}`}
												title="Delete room"
											>
												<i className="fas fa-trash-alt text-lg"></i>
											</button>
										</div>

										{/* Divider */}
										<div className="h-px bg-slate-200 mb-5"></div>

										{/* Room Details Grid */}
										<div className="space-y-4">
											{/* Room Type */}
											<div className="flex items-center justify-between">
												<div className="flex items-center gap-2">
													<div className="h-8 w-8 rounded-lg bg-blue-100/50 flex items-center justify-center">
														<i className="fas fa-wind text-blue-600 text-sm"></i>
													</div>
													<span className="text-sm font-medium text-slate-600">Type</span>
												</div>
													<span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${r.ac_type === 'AC'
														? 'bg-blue-100 text-blue-700 border border-blue-200'
														: 'bg-orange-100 text-orange-700 border border-orange-200'
													}`}>
													{r.ac_type}
												</span>
											</div>

											{/* Capacity */}
											<div className="flex items-center justify-between">
												<div className="flex items-center gap-2">
													<div className="h-8 w-8 rounded-lg bg-purple-100/50 flex items-center justify-center">
														<i className="fas fa-users text-purple-600 text-sm"></i>
													</div>
													<span className="text-sm font-medium text-slate-600">Capacity</span>
												</div>
												<span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700 border border-purple-200">
													{seaterLabel(r.capacity)} Seater
												</span>
											</div>
										</div>
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			)}

			{!hostelForRoom || !floorForRoom ? (
				<div className="border-t border-slate-200 pt-8">
					<div className="text-center py-12 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
						<i className="fas fa-inbox text-3xl mb-3 opacity-50"></i>
						<p className="font-medium">Select a hostel and floor to view rooms.</p>
					</div>
				</div>
			) : null}

			{/* Toast Notification */}
			<Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

			{/* Delete Confirmation Modal */}
			{deleteConfirm.isOpen && (
				<div className="fixed inset-0 bg-gray-900 bg-opacity-50 backdrop-blur-sm z-[100] flex items-center justify-center p-3 xs:p-4" role="dialog" aria-modal="true" aria-labelledby="deleteRoomTitle" aria-describedby="deleteRoomDescription">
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
								<h2 id="deleteRoomTitle" className="text-lg xs:text-xl font-black text-gray-900 tracking-tight leading-tight">
									Confirm Deletion
								</h2>
							</div>

							{/* Instructions Text */}
							<p id="deleteRoomDescription" className="text-xs xs:text-sm text-gray-700 leading-relaxed font-semibold">
								Are you sure you want to delete <span className="text-orange-600 font-black underline decoration-orange-300 underline-offset-2">Room {deleteConfirm.roomNumber}</span> from <span className="text-orange-600 font-bold">{deleteConfirm.floorName}</span>?
							</p>

							<div className="text-[10px] xs:text-xs font-bold text-orange-800/60 uppercase tracking-widest px-3 py-1.5 bg-orange-100/50 rounded-lg inline-block">
								Irreversible Action
							</div>

							{/* Action Buttons */}
							<div className="flex flex-row gap-2 xs:gap-3 pt-2 sm:pt-4">
								<button
									ref={deleteCancelBtnRef}
									onClick={handleCancelDelete}
									disabled={isDeleting}
									type="button"
									className="flex-1 px-3 xs:px-4 py-2.5 xs:py-3 border-2 border-slate-200 text-slate-700 text-xs xs:text-sm font-bold rounded-xl hover:bg-slate-50 hover:-translate-y-0.5 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-300"
								>
									Cancel
								</button>
								<button
									onClick={handleConfirmDelete}
									disabled={isDeleting}
									type="button"
									className="flex-1 px-3 xs:px-4 py-2.5 xs:py-3 bg-orange-600 hover:bg-orange-700 hover:-translate-y-0.5 active:scale-[0.99] disabled:bg-orange-300 disabled:cursor-not-allowed text-white text-xs xs:text-sm font-bold rounded-xl shadow-sm transition-all duration-200 flex items-center justify-center gap-1.5 xs:gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/30"
									aria-busy={isDeleting}
								>
									{isDeleting ? (
										<>
											<i className="fas fa-spinner fa-spin text-xs"></i> <span>Deleting...</span>
										</>
									) : (
										<>
											<i className="fas fa-trash-alt text-xs"></i> <span>Delete Room</span>
										</>
									)}
								</button>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Error Modal */}
			{errorModal.isOpen && (
				<div className="fixed inset-0 bg-gray-900 bg-opacity-50 backdrop-blur-sm flex items-center justify-center p-4 z-50" role="dialog" aria-modal="true" aria-labelledby="errorModalTitle" aria-describedby="errorModalDescription">
					{/* Modal Container */}
						<div className="bg-white max-w-lg w-full rounded-3xl shadow-2xl p-8 transform transition-all duration-200 scale-100 border-t-4 border-orange-500" role="alertdialog" aria-labelledby="errorModalTitle" aria-describedby="errorModalDescription">

						{/* Header/Icon Section */}
						<div className="flex items-start mb-6">
							{/* Icon Circle (Vibrant Orange) */}
							<div className="flex-shrink-0 mr-4 h-12 w-12 bg-orange-600 rounded-full flex items-center justify-center shadow-lg">
								{/* Alert Triangle Icon */}
								<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white w-6 h-6">
									<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3.05h16.94a2 2 0 0 0 1.71-3.05L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
									<line x1="12" y1="9" x2="12" y2="13"></line>
									<line x1="12" y1="17" x2="12.01" y2="17"></line>
								</svg>
							</div>

							{/* Title */}
							<h2 id="errorModalTitle" className="text-2xl font-extrabold text-gray-900 self-center">
								Unable to Delete Room
							</h2>
						</div>

						{/* Body Content */}
						<div className="mb-8 pl-16">
							<p id="errorModalDescription" className="text-gray-700 leading-relaxed font-medium">
								{errorModal.message}
							</p>
						</div>

						{/* Action Button */}
						<div className="mt-6">
							<button
								ref={errorCloseBtnRef}
								onClick={() => setErrorModal({ isOpen: false, message: '' })}
								type="button"
								className="w-full bg-orange-600 text-white font-semibold py-3 px-6 rounded-xl text-lg shadow-sm hover:bg-orange-700 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 flex items-center justify-center tracking-wide focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/30"
								aria-label="Close message and acknowledge understanding"
							>
								<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 text-white w-5 h-5">
									<polyline points="20 6 9 17 4 12"></polyline>
								</svg>
								Understood
							</button>
						</div>

					</div>
				</div>
			)}
		</div>
	)
}

