import React, { useState, useEffect } from 'react'
import Toast from './Toast'

const FLOOR_OPTIONS = [
    'Ground Floor',
    'First Floor',
    'Second Floor',
    'Third Floor',
    'Fourth Floor',
    'Fifth Floor',
    'Sixth Floor',
    'Seventh Floor',
    'Eighth Floor',
    'Ninth Floor',
    'Tenth Floor'
]

export default function FloorManagementTab({ hostels, onAddFloor, onDeleteFloor, onRefresh }) {
    const [selectedHostel, setSelectedHostel] = useState('')
    const [floorName, setFloorName] = useState('')
    const [floors, setFloors] = useState([])
    const [isLoading, setIsLoading] = useState(false)
    const [toast, setToast] = useState({ message: '', type: 'success' })
    const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, floorId: null, floorName: '', hostelName: '' })
    const [isDeleting, setIsDeleting] = useState(false)
    const [errorModal, setErrorModal] = useState({ isOpen: false, message: '' })

    useEffect(() => {
        if (selectedHostel) {
            const hostel = hostels.find(h => h.id === selectedHostel)
            setFloors(hostel?.floors || [])
        } else {
            setFloors([])
        }
    }, [selectedHostel, hostels])

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!selectedHostel || !floorName.trim()) return

        const normalizedFloorName = floorName.trim().toLowerCase()
        const floorAlreadyExists = floors.some(
            (floor) => String(floor?.name || '').trim().toLowerCase() === normalizedFloorName
        )

        if (floorAlreadyExists) {
            setToast({ message: `"${floorName.trim()}" already exists in this hostel. Please select a different floor.`, type: 'error' })
            return
        }

        setIsLoading(true)
        try {
            await onAddFloor(selectedHostel, floorName.trim())
            setFloorName('')
            setToast({ message: 'Floor added successfully!', type: 'success' })
            setIsLoading(false)
            await onRefresh()
        } catch (error) {
            setToast({ message: 'Failed to add floor. Please try again.', type: 'error' })
            setIsLoading(false)
        }
    }

    const handleDeleteClick = (floorId, floorName) => {
        const hostel = hostels.find(h => h.id === selectedHostel)
        setDeleteConfirm({
            isOpen: true,
            floorId,
            floorName,
            hostelName: hostel?.name || ''
        })
    }

    const handleConfirmDelete = async () => {
        setIsDeleting(true)
        try {
            const hostel = hostels.find(h => h.id === selectedHostel)
            await onDeleteFloor(selectedHostel, deleteConfirm.floorId, hostel?.name, deleteConfirm.floorName)
            setToast({ message: `${deleteConfirm.floorName} deleted successfully!`, type: 'success' })
            setDeleteConfirm({ isOpen: false, floorId: null, floorName: '', hostelName: '' })
            setIsDeleting(false)
            await onRefresh()
        } catch (error) {
            setIsDeleting(false)
            setDeleteConfirm({ isOpen: false, floorId: null, floorName: '', hostelName: '' })

            const errorMessage = error.message || error.detail || 'Unknown error'

            // Handle foreign key constraint error
            if (errorMessage.includes('foreign key constraint') || errorMessage.includes('violates foreign key')) {
                setErrorModal({
                    isOpen: true,
                    message: `Cannot delete "${deleteConfirm.floorName}" because there are rooms or transfer records associated with this floor. Please delete or reassign those records first.`
                })
            } else if (errorMessage.includes('violates')) {
                setErrorModal({
                    isOpen: true,
                    message: `Cannot delete "${deleteConfirm.floorName}" because it is in use. Please remove all associated records first.`
                })
            } else {
                setErrorModal({
                    isOpen: true,
                    message: `Failed to delete floor: ${errorMessage}`
                })
            }
        }
    }

    const handleCancelDelete = () => {
        setDeleteConfirm({ isOpen: false, floorId: null, floorName: '', hostelName: '' })
    }

    return (
        <div>
            {/* Add New Floor Section */}
            <div className="mb-10 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm transition-all duration-200">
                <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">Add a New Floor</h3>
                        <p className="text-sm font-medium text-slate-500 mt-1">Select hostel and assign structured floor levels.</p>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 w-fit">
                        <i className="fas fa-layer-group"></i>
                        Ground to Tenth floor supported
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Form Fields Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                        {/* Select Hostel */}
                        <div>
                            <label htmlFor="hostel-select-floor" className="block text-sm font-semibold text-slate-700 mb-2">
                                Select Hostel
                            </label>
                            <div className="relative group">
                                <div className="absolute left-0 top-0 bottom-0 w-12 bg-orange-500/15 rounded-l-lg flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors pointer-events-none z-10">
                                    <i className="fas fa-building"></i>
                                </div>
                                <select
                                    id="hostel-select-floor"
                                    required
                                    value={selectedHostel}
                                    onChange={(e) => setSelectedHostel(e.target.value)}
                                    className="w-full pl-14 pr-4 py-3 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all duration-200 group-hover:shadow-md group-hover:shadow-orange-500/10 appearance-none cursor-pointer font-medium"
                                    style={{ border: '2px solid #94a3b8' }}
                                >
                                    <option value="">Select hostel</option>
                                    {hostels.map((hostel) => (
                                        <option key={hostel.id} value={hostel.id} className="text-slate-900">
                                            {hostel.name}
                                        </option>
                                    ))}
                                </select>
                                {/* Dropdown Arrow */}
                                <div className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center pointer-events-none text-slate-500">
                                    <i className="fas fa-chevron-down text-xs"></i>
                                </div>
                            </div>
                        </div>

                        {/* Floor Name/Number */}
                        <div>
                            <label htmlFor="floor-name" className="block text-sm font-semibold text-slate-700 mb-2">
                                Floor Name/Number
                            </label>
                            <div className="relative group">
                                <div className="absolute left-0 top-0 bottom-0 w-12 bg-orange-500/15 rounded-l-lg flex items-center justify-center text-orange-500 group-hover:bg-orange-500/25 transition-colors">
                                    <i className="fas fa-layer-group"></i>
                                </div>
                                <select
                                    id="floor-name"
                                    required
                                    value={floorName}
                                    onChange={(e) => setFloorName(e.target.value)}
                                    className="w-full pl-14 pr-4 py-3 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all duration-200 group-hover:shadow-md group-hover:shadow-orange-500/10 appearance-none cursor-pointer font-medium"
                                    style={{ border: '2px solid #94a3b8' }}
                                >
                                    <option value="">Select floor</option>
                                    {FLOOR_OPTIONS.map((floor) => (
                                        <option key={floor} value={floor} className="text-slate-900">
                                            {floor}
                                        </option>
                                    ))}
                                </select>
                                <div className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center pointer-events-none text-slate-500">
                                    <i className="fas fa-chevron-down text-xs"></i>
                                </div>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="bg-orange-500 hover:bg-orange-600 hover:-translate-y-0.5 active:scale-[0.99] disabled:bg-orange-400 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-8 rounded-xl shadow-sm transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-80 h-11 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25"
                        >
                            {isLoading ? (
                                <>
                                    <i className="fas fa-spinner fa-spin"></i> Adding...
                                </>
                            ) : (
                                <>
                                    <i className="fas fa-plus"></i> Add Floor
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>

            {/* Existing Floors Section */}
            {selectedHostel && (
                <div className="border-t border-slate-200 pt-8">
                    <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                            Existing Floors in {hostels.find(h => h.id === selectedHostel)?.name}
                        </h4>
                        <span className="inline-flex w-fit items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-600">
                            {floors.length} floor{floors.length === 1 ? '' : 's'}
                        </span>
                    </div>

                    <div className="space-y-3">
                        {floors.length === 0 ? (
                            <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                <i className="fas fa-inbox text-3xl mb-3 opacity-50"></i>
                                <p className="font-medium">No floors added yet.</p>
                                <p className="text-sm mt-1">Add your first floor using the form above.</p>
                            </div>
                        ) : (
                            floors.map((floor) => (
                                <div
                                    key={floor.id}
                                    className="flex items-center justify-between bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-orange-300 hover:-translate-y-0.5 transition-all duration-200 group"
                                >
                                    <div className="flex items-center gap-3 flex-1">
                                        <div className="h-10 w-10 rounded-lg bg-orange-500 flex items-center justify-center text-white shadow-sm transition-all flex-shrink-0">
                                            <i className="fas fa-layer-group text-sm"></i>
                                        </div>
                                        <span className="font-semibold text-slate-900 text-base">{floor.name}</span>
                                    </div>
                                    <button
                                        onClick={() => handleDeleteClick(floor.id, floor.name)}
                                        className="flex-shrink-0 text-slate-400 hover:text-orange-600 hover:bg-orange-50 p-2 rounded-lg transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20"
                                        title="Delete floor"
                                    >
                                        <i className="fas fa-trash-alt text-lg"></i>
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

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
                            <p className="text-xs xs:text-sm text-gray-700 leading-relaxed font-semibold">
                                Are you sure you want to delete <span className="text-orange-600 font-black underline decoration-orange-300 underline-offset-2">{deleteConfirm.floorName}</span> from <span className="text-orange-600 font-bold">{deleteConfirm.hostelName}</span>?
                            </p>

                            <div className="text-[10px] xs:text-xs font-bold text-orange-800/60 uppercase tracking-widest px-3 py-1.5 bg-orange-100/50 rounded-lg inline-block">
                                Irreversible Action
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-row gap-2 xs:gap-3 pt-2 sm:pt-4">
                                <button
                                    onClick={handleCancelDelete}
                                    disabled={isDeleting}
                                    className="flex-1 px-3 xs:px-4 py-2.5 xs:py-3 border-2 border-slate-200 text-slate-700 text-xs xs:text-sm font-bold rounded-xl hover:bg-slate-50 hover:-translate-y-0.5 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleConfirmDelete}
                                    disabled={isDeleting}
                                    className="flex-1 px-3 xs:px-4 py-2.5 xs:py-3 bg-orange-600 hover:bg-orange-700 hover:-translate-y-0.5 active:scale-[0.99] disabled:bg-orange-300 disabled:cursor-not-allowed text-white text-xs xs:text-sm font-bold rounded-xl shadow-sm transition-all duration-200 flex items-center justify-center gap-1.5 xs:gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25"
                                >
                                    {isDeleting ? (
                                        <>
                                            <i className="fas fa-spinner fa-spin text-xs"></i> <span>Deleting...</span>
                                        </>
                                    ) : (
                                        <>
                                            <i className="fas fa-trash-alt text-xs"></i> <span>Delete Floor</span>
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
                <div className="fixed inset-0 bg-gray-900 bg-opacity-50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    {/* Modal Container */}
                    <div className="bg-white max-w-lg w-full rounded-3xl shadow-2xl p-8 transform transition-all duration-200 scale-100 border-t-6 border-orange-500" role="alertdialog" aria-modal="true" aria-labelledby="errorModalTitle" aria-describedby="errorModalDescription">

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
                                Unable to Delete Floor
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
                                onClick={() => setErrorModal({ isOpen: false, message: '' })}
                                className="w-full bg-orange-600 text-white font-semibold py-3 px-6 rounded-xl text-lg shadow-sm hover:bg-orange-700 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 flex items-center justify-center tracking-wide focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25"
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
