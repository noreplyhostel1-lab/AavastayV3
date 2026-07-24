import React, { useState, useEffect, useRef } from 'react'
import Toast from './Toast'

export default function RentManagementTab({ hostels, onSetRent, onDeleteRent, onEditRent, onRefresh }) {
  const [selectedHostel, setSelectedHostel] = useState('')
  const [acType, setAcType] = useState('')
  const [seaterType, setSeaterType] = useState('')
  const [rentAmount, setRentAmount] = useState('')
  const [filterAcType, setFilterAcType] = useState('all')
  const [rents, setRents] = useState({})
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [rentToDelete, setRentToDelete] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [toast, setToast] = useState(null)
  const [deleteInput, setDeleteInput] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [errorModal, setErrorModal] = useState({ open: false, title: '', message: '' })
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [duplicateRent, setDuplicateRent] = useState(null)
  const rentAmountRef = useRef(null)

  useEffect(() => {
    if (selectedHostel) {
      const hostel = hostels.find(h => h.id === selectedHostel)
      setRents(hostel?.rents || {})
    } else {
      setRents({})
    }
  }, [selectedHostel, hostels])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!selectedHostel || !acType || !seaterType || !rentAmount) {
      setToast({ type: 'warning', message: 'Please fill in all fields' })
      return
    }

    const amount = parseFloat(rentAmount)
    if (isNaN(amount) || amount <= 0) {
      setToast({ type: 'error', message: 'Please enter a valid rent amount.' })
      return
    }

    // Check if rent already exists
    const existingRent = rents[acType]?.[seaterType]
    if (existingRent !== undefined && existingRent !== null) {
      // Rent already exists - show duplicate modal
      setDuplicateRent({
        acType,
        seaterType,
        existingAmount: existingRent,
        newAmount: amount
      })
      setShowDuplicateModal(true)
      return
    }

    // Proceed with setting rent if it doesn't exist
    setIsLoading(true)
    try {
      // 1. Call Backend (Near-instant update now in AdminDashboard)
      await onSetRent(selectedHostel, acType, seaterType, amount)

      // 2. Clear Form immediately
      const savedAc = acType
      const savedSeater = seaterMap[seaterType]
      setAcType('')
      setSeaterType('')
      setRentAmount('')
      setDeleteInput('')

      // 3. Trigger Toast AFTER data is confirmed saved
      setToast({ type: 'success', message: `Rent set successfully for ${savedAc} ${savedSeater}` })

      // Note: We don't call onRefresh() here because handleSetRent already updates the local state in AdminDashboard instantly.
    } catch (error) {
      console.error('Set Rent Error:', error)
      setToast({ type: 'error', message: error.message || 'Failed to set rent' })
    } finally {
      // 4. Finally stop the spinner
      setIsLoading(false)
    }
  }

  const handleDeleteClick = (acTypeToDelete, seaterTypeToDelete) => {
    setRentToDelete({ acType: acTypeToDelete, seaterType: seaterTypeToDelete })
    setShowDeleteModal(true)
    setDeleteInput('')
    setDeleteConfirm(false)
  }

  const handleConfirmDelete = async () => {
    if (rentToDelete && selectedHostel) {
      const expectedText = `${rentToDelete.acType} ${seaterMap[rentToDelete.seaterType]}`
      if (deleteInput !== expectedText) {
        setToast({ type: 'error', message: `Please type "${expectedText}" to confirm deletion` })
        return
      }

      setIsDeleting(true)
      try {
        const hostel = hostels.find(h => h.id === selectedHostel)
        await onDeleteRent(selectedHostel, rentToDelete.acType, rentToDelete.seaterType, hostel?.name)
        setToast({ type: 'success', message: 'Rent setting deleted successfully' })
        setRentToDelete(null)
        setShowDeleteModal(false)
        setDeleteInput('')
        setDeleteConfirm(false)
        await onRefresh()
      } catch (error) {
        setToast({ type: 'error', message: error.message || 'Failed to delete rent setting' })
      } finally {
        setIsDeleting(false)
      }
    }
  }

  const handleEdit = (acTypeToEdit, seaterTypeToEdit, currentAmount) => {
    setSelectedHostel(selectedHostel) // Keep current hostel selected
    setAcType(acTypeToEdit)
    setSeaterType(seaterTypeToEdit)
    setRentAmount(currentAmount.toString())
    // Scroll to rent amount input field
    setTimeout(() => {
      if (rentAmountRef.current) {
        rentAmountRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
        rentAmountRef.current.focus()
      }
    }, 100)
  }

  const seaterMap = { '1': 'One Seater', '2': 'Two Seater', '3': 'Three Seater', '4': 'Four Seater' }

  const getRentRows = () => {
    const rows = []
    const acTypesToShow = filterAcType === 'all' ? ['AC', 'Non-AC'] : [filterAcType]

    acTypesToShow.forEach(acTypeKey => {
      if (rents[acTypeKey]) {
        Object.entries(rents[acTypeKey]).forEach(([seater, amount]) => {
          rows.push({
            acType: acTypeKey,
            seaterType: seater,
            amount: amount
          })
        })
      }
    })

    return rows
  }

  const rentRows = getRentRows()

  return (
    <div>
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      {/* Duplicate Rent Modal */}
      {showDuplicateModal && duplicateRent && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full my-auto overflow-hidden">
            <div className="bg-emerald-700 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <i className="fas fa-info-circle text-white text-base"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Rate Already Exists</h3>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="px-6 py-5 space-y-3 max-h-96 overflow-y-auto">
              {/* Description */}
              <p className="text-slate-800 text-sm leading-relaxed font-medium">
                <span className="font-bold text-emerald-700">{duplicateRent.acType} {seaterMap[duplicateRent.seaterType]}</span> rent is already configured.
              </p>

              {/* Amount Comparison Card */}
              <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-4 space-y-3">
                {/* Current Amount */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-emerald-200 rounded-lg flex items-center justify-center">
                      <i className="fas fa-tag text-emerald-700 text-xs"></i>
                    </div>
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">Current</span>
                  </div>
                  <span className="text-lg font-bold text-emerald-700">₹{duplicateRent.existingAmount.toLocaleString('en-IN')}</span>
                </div>

                {/* Divider */}
                <div className="border-t border-emerald-200"></div>

                {/* New Amount */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-200 rounded-lg flex items-center justify-center">
                      <i className="fas fa-arrow-up text-green-700 text-xs"></i>
                    </div>
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">New</span>
                  </div>
                  <span className="text-lg font-bold text-green-700">₹{duplicateRent.newAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Quick Info */}
              <div className="bg-emerald-50 border-l-4 border-emerald-600 rounded p-3">
                <p className="text-xs text-emerald-900 font-semibold flex items-start gap-2">
                  <i className="fas fa-lightbulb text-emerald-600 mt-0.5 flex-shrink-0"></i>
                  <span>Update, delete the old one, or cancel.</span>
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 px-6 py-4 bg-slate-100 border-t border-slate-300">
              <button
                onClick={async () => {
                  setIsDeleting(true)
                  try {
                    await onDeleteRent(selectedHostel, duplicateRent.acType, duplicateRent.seaterType, hostels.find(h => h.id === selectedHostel)?.name)
                    await onSetRent(selectedHostel, duplicateRent.acType, duplicateRent.seaterType, duplicateRent.newAmount)
                    setToast({ type: 'success', message: `Rent updated for ${duplicateRent.acType} ${seaterMap[duplicateRent.seaterType]}` })
                    setShowDuplicateModal(false)
                    setDuplicateRent(null)
                    setAcType('')
                    setSeaterType('')
                    setRentAmount('')
                    await onRefresh()
                  } catch (error) {
                    setToast({ type: 'error', message: error.message || 'Failed to update rent' })
                  } finally {
                    setIsDeleting(false)
                  }
                }}
                disabled={isDeleting}
                className="w-full px-3 py-2.5 rounded-lg bg-green-700 text-white font-bold text-sm hover:bg-green-800 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/25"
              >
                {isDeleting ? (
                  <>
                    <i className="fas fa-spinner fa-spin text-xs"></i>
                    Updating...
                  </>
                ) : (
                  <>
                    <i className="fas fa-edit text-xs"></i>
                    Update Rent
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  handleDeleteClick(duplicateRent.acType, duplicateRent.seaterType)
                  setShowDuplicateModal(false)
                  setDuplicateRent(null)
                  setAcType('')
                  setSeaterType('')
                  setRentAmount('')
                }}
                className="w-full px-3 py-2.5 rounded-lg bg-red-700 text-white font-bold text-sm hover:bg-red-800 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 shadow-sm flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/25"
              >
                <i className="fas fa-trash-alt text-xs"></i>
                Delete Old Rent
              </button>

              <button
                onClick={() => {
                  setShowDuplicateModal(false)
                  setDuplicateRent(null)
                }}
                className="w-full px-3 py-2.5 rounded-lg bg-slate-300 text-slate-800 font-bold text-sm hover:bg-slate-400 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-400/40"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full mx-4 overflow-hidden">
            <div className="bg-orange-600 px-6 py-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <i className="fas fa-exclamation-circle"></i>
                Delete Rent Setting
              </h3>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <p className="text-slate-700">
                Are you sure you want to delete the rent setting for <span className="font-semibold text-orange-600">{rentToDelete?.acType} {seaterMap[rentToDelete?.seaterType]}</span>?
              </p>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <p className="text-sm text-slate-700 mb-2">
                  <span className="font-semibold">Type to confirm:</span>
                </p>
                <p className="text-sm font-mono bg-white border-2 border-orange-300 rounded px-3 py-2 mb-2 text-orange-600">
                  {rentToDelete?.acType} {seaterMap[rentToDelete?.seaterType]}
                </p>
                <input
                  type="text"
                  value={deleteInput}
                  onChange={(e) => {
                    setDeleteInput(e.target.value)
                    setDeleteConfirm(e.target.value === `${rentToDelete?.acType} ${seaterMap[rentToDelete?.seaterType]}`)
                  }}
                  placeholder="Type above text to confirm"
                  className="w-full px-3 py-2 border-2 rounded-lg focus:outline-none focus:border-orange-400 focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all duration-200 text-slate-900 font-semibold"
                  style={{ border: '2px solid #94a3b8' }}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 px-6 py-4 bg-slate-50 border-t border-slate-200">
              <button
                onClick={() => {
                  setShowDeleteModal(false)
                  setRentToDelete(null)
                  setDeleteInput('')
                  setDeleteConfirm(false)
                }}
                disabled={isDeleting}
                className="flex-1 px-4 py-2 rounded-lg border-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-400/40"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={!deleteConfirm || isDeleting}
                className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/25"
              >
                {isDeleting ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    Deleting...
                  </>
                ) : (
                  <>
                    <i className="fas fa-trash"></i>
                    Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Form Section */}
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm transition-all duration-200">
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
            <div className="w-11 h-11 sm:w-12 sm:h-12 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-sm">
              <i className="fas fa-money-bill-wave"></i>
            </div>
            Rent Configuration
          </h3>
          <p className="text-slate-600 mt-2 ml-14 font-medium">Set universal rent rates for your hostel rooms</p>

          <form onSubmit={handleSubmit} className="mt-5 bg-slate-50 rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Hostel Select */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">
                <i className="fas fa-building text-orange-500 mr-2"></i>
                Hostel
              </label>
              <div className="relative group">
                <select
                  required
                  value={selectedHostel}
                  onChange={(e) => setSelectedHostel(e.target.value)}
                  className="w-full pl-4 pr-10 py-2 border-2 rounded-lg focus:border-orange-500 focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all duration-200 bg-white text-slate-900 font-semibold appearance-none cursor-pointer"
                  style={{ border: '2px solid #94a3b8' }}
                >
                  <option value="" className="text-slate-900">Select hostel</option>
                  {hostels.map((hostel) => (
                    <option key={hostel.id} value={hostel.id} className="text-slate-900">
                      {hostel.name}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 group-hover:text-orange-500 transition-colors">
                  <i className="fas fa-chevron-down text-xs"></i>
                </div>
              </div>
            </div>

            {/* AC Type Select */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">
                <i className="fas fa-wind text-orange-500 mr-2"></i>
                Room Type
              </label>
              <div className="relative group">
                <select
                  required
                  value={acType}
                  onChange={(e) => setAcType(e.target.value)}
                  className="w-full pl-4 pr-10 py-2 border-2 rounded-lg focus:border-orange-500 focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all duration-200 bg-white text-slate-900 font-semibold appearance-none cursor-pointer"
                  style={{ border: '2px solid #94a3b8' }}
                >
                  <option value="" className="text-slate-900">Select room type</option>
                  <option value="Non-AC" className="text-slate-900">Non-AC</option>
                  <option value="AC" className="text-slate-900">AC</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 group-hover:text-orange-500 transition-colors">
                  <i className="fas fa-chevron-down text-xs"></i>
                </div>
              </div>
            </div>

            {/* Seater Type Select */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">
                <i className="fas fa-bed text-orange-500 mr-2"></i>
                Seater Type
              </label>
              <div className="relative group">
                <select
                  required
                  value={seaterType}
                  onChange={(e) => setSeaterType(e.target.value)}
                  className="w-full pl-4 pr-10 py-2 border-2 rounded-lg focus:border-orange-500 focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all duration-200 bg-white text-slate-900 font-semibold appearance-none cursor-pointer"
                  style={{ border: '2px solid #94a3b8' }}
                >
                  <option value="" className="text-slate-900">Select seater</option>
                  <option value="1" className="text-slate-900">One Seater</option>
                  <option value="2" className="text-slate-900">Two Seater</option>
                  <option value="3" className="text-slate-900">Three Seater</option>
                  <option value="4" className="text-slate-900">Four Seater</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 group-hover:text-orange-500 transition-colors">
                  <i className="fas fa-chevron-down text-xs"></i>
                </div>
              </div>
            </div>

            {/* Rent Amount Input */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">
                <i className="fas fa-coins text-orange-500 mr-2"></i>
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-orange-600 font-bold text-lg">₹</span>
                <input
                  ref={rentAmountRef}
                  type="text"
                  required
                  value={rentAmount}
                  onChange={(e) => {
                    const value = e.target.value.replace(/[^0-9]/g, '')
                    setRentAmount(value)
                  }}
                  placeholder="0"
                  className={`w-full pl-8 pr-4 py-2 rounded-lg focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20 transition-all duration-200 text-slate-900 font-bold ${rentAmount ? 'bg-orange-50 shadow-sm' : 'bg-white'}`}
                  style={{ border: '2px solid #94a3b8' }}
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-6 w-full bg-orange-600 text-white font-bold py-3 rounded-lg hover:bg-orange-700 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25"
          >
            {isLoading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                Processing...
              </>
            ) : (
              <>
                <i className="fas fa-plus-circle"></i>
                Set Rent
              </>
            )}
          </button>
          </form>
        </div>
      </div>

      {/* Existing Rent Settings */}
      {selectedHostel && (
        <div className="mt-8 space-y-6">
          {/* Header */}
          <div>
            <h4 className="text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center text-white shadow-sm">
                <i className="fas fa-receipt"></i>
              </div>
              Active Rates - {hostels.find(h => h.id === selectedHostel)?.name}
            </h4>
          </div>

          {/* Filter Section */}
          <div className="bg-slate-50 rounded-2xl shadow-sm border border-slate-200 p-3 xs:p-4 sm:p-5">
            <p className="text-[10px] xs:text-xs font-black text-slate-700 mb-2.5 sm:mb-3 uppercase tracking-[0.15em] opacity-80">
              <i className="fas fa-filter mr-1 text-[8px] xs:text-xs"></i> Filter by Type
            </p>
            <div className="flex flex-wrap items-center gap-2 xs:gap-3 sm:gap-4">
              {['all', 'AC', 'Non-AC'].map((filter) => (
                <label
                  key={filter}
                  className="flex items-center gap-1.5 xs:gap-2 cursor-pointer group"
                >
                  <div className="relative flex items-center justify-center">
                    <input
                      type="radio"
                      name="rent-filter"
                      value={filter}
                      checked={filterAcType === filter}
                      onChange={(e) => setFilterAcType(e.target.value)}
                      className="peer w-3 h-3 xs:w-4 xs:h-4 opacity-0 absolute cursor-pointer z-10"
                    />
                    <div className={`w-3.5 h-3.5 xs:w-5 xs:h-5 rounded-full border-2 transition-all duration-200 flex items-center justify-center ${filterAcType === filter ? 'border-orange-600 bg-orange-600' : 'border-slate-400 bg-white group-hover:border-orange-400'}`}>
                      <div className={`w-1 h-1 xs:w-1.5 xs:h-1.5 rounded-full bg-white transition-transform duration-200 ${filterAcType === filter ? 'scale-100' : 'scale-0'}`}></div>
                    </div>
                  </div>
                  <span className={`font-bold transition-all duration-200 text-[10px] xs:text-xs sm:text-sm tracking-tight ${filterAcType === filter ? 'text-orange-800 bg-white shadow-sm px-2 py-0.5 xs:px-3 xs:py-1 rounded-lg border border-orange-200/50' : 'text-slate-600 group-hover:text-orange-700'}`}>
                    {filter === 'all' ? 'All Types' : filter}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Rent Settings Table/Cards */}
          {rentRows.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center shadow-sm">
              <i className="fas fa-inbox text-slate-400 text-5xl mb-3"></i>
              <p className="text-slate-800 font-bold text-lg">No Rates Configured</p>
              <p className="text-slate-600 text-sm mt-2 font-medium">Add rent rates using the form above</p>
            </div>
          ) : (
            <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {rentRows.map((row, idx) => (
                <div
                  key={idx}
                  className={`group relative h-56 rounded-3xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden border ${row.acType === 'AC' ? 'bg-blue-50 border-blue-200' : 'bg-orange-50 border-orange-200'}`}
                >
                  <div className={`h-1 w-full ${row.acType === 'AC' ? 'bg-blue-500' : 'bg-orange-500'}`} />

                  {/* Card content */}
                  <div className="relative h-full p-4 sm:p-6 flex flex-col justify-between text-slate-900">
                    {/* Top Section - AC/Non-AC Type */}
                    <div className="flex items-start justify-between">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-600 uppercase tracking-wider">Room Type</span>
                        <h3 className="text-lg sm:text-xl font-bold">{row.acType}</h3>
                      </div>
                      {/* Contactless icon */}
                      <div className="text-2xl sm:text-3xl text-slate-400 group-hover:text-slate-500 transition-colors duration-200">
                        <i className="fas fa-wave-square"></i>
                      </div>
                    </div>

                    {/* Middle Section - Amount Display (Card Number style) */}
                    <div className="space-y-2">
                      <p className="text-xs text-slate-600 uppercase tracking-wider font-semibold">Monthly Rent</p>
                      <p className="text-3xl sm:text-4xl font-bold tracking-wider text-slate-900">
                        ₹{row.amount.toLocaleString('en-IN')}
                      </p>
                    </div>

                    {/* Bottom Section - Details */}
                    <div className="flex items-end justify-between">
                      <div className="flex flex-col gap-1">
                        <p className="text-xs text-slate-600 font-semibold uppercase">Seater Type</p>
                        <p className="text-sm sm:text-base font-bold">{seaterMap[row.seaterType]}</p>
                      </div>
                      <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${row.acType === 'AC' ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-orange-100 text-orange-700 border-orange-200'}`}>
                        {row.acType}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons - Appear on hover */}
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-3 sm:gap-4">
                    <button
                      onClick={() => handleEdit(row.acType, row.seaterType, row.amount)}
                      className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white text-orange-600 font-bold shadow-sm hover:bg-slate-100 hover:-translate-y-0.5 transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/20"
                      title="Edit Rent"
                    >
                      <i className="fas fa-pencil-alt text-lg sm:text-xl"></i>
                    </button>
                    <button
                      onClick={() => handleDeleteClick(row.acType, row.seaterType)}
                      className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-red-600 text-white font-bold shadow-sm hover:bg-red-700 hover:-translate-y-0.5 transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/25"
                      title="Delete Rent"
                    >
                      <i className="fas fa-trash-alt text-lg sm:text-xl"></i>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
