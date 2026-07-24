import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react'

const MapAddressPicker = forwardRef(({ onLocationSelect, initialAddress = '', initialCoords = null }, ref) => {
    const mapContainerRef = useRef(null)
    const mapRef = useRef(null)
    const markerRef = useRef(null)
    const inputRef = useRef(null)
    const autocompleteRef = useRef(null)
    const searchTimeoutRef = useRef(null)
    const placesServiceRef = useRef(null)

    const [searchQuery, setSearchQuery] = useState(initialAddress)
    const [selectedLocation, setSelectedLocation] = useState(initialCoords)
    const [isGettingLocation, setIsGettingLocation] = useState(false)
    const [mapError, setMapError] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    const [suggestions, setSuggestions] = useState([])
    const [showSuggestions, setShowSuggestions] = useState(false)
    const [isSearching, setIsSearching] = useState(false)
    const [isSearchingSuggestions, setIsSearchingSuggestions] = useState(false)

    useImperativeHandle(ref, () => ({
        getCurrentLocation
    }))

    useEffect(() => {
        const apiKey = import.meta.env.VITE_OLA_MAPS_API_KEY

        if (!apiKey) {
            setMapError('VITE_OLA_MAPS_API_KEY is not defined in your .env file.')
            setIsLoading(false)
            return
        }

        const loadScriptAndCSS = () => {
            return new Promise((resolve, reject) => {
                if (window.maplibregl) {
                    resolve()
                    return
                }
                const link = document.createElement('link')
                link.rel = 'stylesheet'
                link.href = 'https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.css'
                document.head.appendChild(link)

                const script = document.createElement('script')
                script.id = 'olamaps-sdk'
                script.src = 'https://unpkg.com/maplibre-gl@3.6.2/dist/maplibre-gl.js'
                script.async = true
                script.defer = true
                script.onload = resolve
                script.onerror = reject
                document.head.appendChild(script)
            })
        }

        const initOlaMaps = async () => {
            try {
                await loadScriptAndCSS()

                const defaultCenter = initialCoords ?
                    [initialCoords.lng, initialCoords.lat] :
                    [78.9629, 20.5937] // Center of India [lng, lat]

                const map = new window.maplibregl.Map({
                    container: mapContainerRef.current,
                    style: 'https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard/style.json',
                    center: defaultCenter,
                    zoom: initialCoords ? 16 : 5,
                    transformRequest: (url, resourceType) => {
                        if (url.includes('api.olamaps.io')) {
                            return {
                                url: `${url}${url.includes('?') ? '&' : '?'}api_key=${apiKey}`
                            }
                        }
                    }
                })

                mapRef.current = map

                // Add navigation controls
                map.addControl(new window.maplibregl.NavigationControl(), 'bottom-right')

                const marker = new window.maplibregl.Marker({
                    draggable: true,
                    color: '#ea580c' // Orange-600
                })
                    .setLngLat(defaultCenter)

                if (initialCoords) {
                    marker.addTo(map)
                }

                markerRef.current = marker

                map.on('click', (e) => {
                    const lat = e.lngLat.lat
                    const lng = e.lngLat.lng
                    updateLocation(lat, lng, true)
                })

                marker.on('dragend', () => {
                    const pos = marker.getLngLat()
                    updateLocation(pos.lat, pos.lng, false)
                })

                map.on('load', () => {
                    setIsLoading(false)
                })

                map.on('error', (e) => {
                    console.error('Ola Maps MapLibre Error: ', e)
                })
            } catch (error) {
                console.error('Map initialization error:', error)
                setMapError('Failed to initialize Ola Maps. Please check your network or API key.')
                setIsLoading(false)
            }
        }

        const updateLocation = async (lat, lng, moveMarker = true, address = null) => {
            if (moveMarker && markerRef.current) {
                if (!markerRef.current._map) {
                    markerRef.current.addTo(mapRef.current)
                }
                markerRef.current.setLngLat([lng, lat])
            }

            let finalAddress = address
            if (!finalAddress) {
                finalAddress = await reverseGeocode(lat, lng)
            }

            const locationData = { lat, lng, address: finalAddress }
            setSelectedLocation(locationData)
            setSearchQuery(finalAddress || '')

            if (onLocationSelect) {
                onLocationSelect(locationData)
            }
        }

        const reverseGeocode = async (lat, lng) => {
            try {
                const response = await fetch(`https://api.olamaps.io/places/v1/reverse-geocode?latlng=${lat},${lng}&api_key=${apiKey}`)
                if (!response.ok) throw new Error('Network error')
                const data = await response.json()
                if (data.results && data.results.length > 0) {
                    return data.results[0].formatted_address
                }
            } catch (err) {
                console.error('Ola Reverse Geocode error:', err)
            }
            return `${lat.toFixed(6)}, ${lng.toFixed(6)}`
        }

        initOlaMaps()

        return () => {
            // Cleanup map instance if necessary
            if (mapRef.current) {
                mapRef.current.remove()
                mapRef.current = null
            }
        }
    }, [])

    // Debounced search for suggestions
    const handleSearchInput = (e) => {
        const value = e.target.value
        setSearchQuery(value)

        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current)
        }

        if (value.length < 3) {
            setSuggestions([])
            setShowSuggestions(false)
            setIsSearchingSuggestions(false)
            return
        }

        setIsSearchingSuggestions(true)
        searchTimeoutRef.current = setTimeout(() => {
            fetchSuggestions(value)
        }, 500)
    }

    const fetchSuggestions = async (query) => {
        const apiKey = import.meta.env.VITE_OLA_MAPS_API_KEY
        if (!apiKey || !query) {
            setIsSearchingSuggestions(false)
            return
        }

        try {
            const response = await fetch(`https://api.olamaps.io/places/v1/autocomplete?input=${encodeURIComponent(query)}&api_key=${apiKey}`)
            if (!response.ok) throw new Error('Autosuggest error')
            const data = await response.json()

            if (data.predictions && data.predictions.length > 0) {
                // Map results to fit our existing UI format
                const formattedResults = data.predictions.map(place => ({
                    name: place.structured_formatting?.main_text || place.description,
                    formatted_address: place.description,
                    geometry: {
                        location: {
                            lat: () => parseFloat(place.geometry.location.lat),
                            lng: () => parseFloat(place.geometry.location.lng)
                        }
                    }
                }))
                setSuggestions(formattedResults.slice(0, 5))
                setShowSuggestions(true)
            } else {
                setSuggestions([])
                setShowSuggestions(false)
            }
        } catch (err) {
            console.error(err)
            setSuggestions([])
            setShowSuggestions(false)
        } finally {
            setIsSearchingSuggestions(false)
        }
    }

    const handleSelectSuggestion = (place) => {
        if (!place.geometry || !place.geometry.location) return

        const lat = place.geometry.location.lat()
        const lng = place.geometry.location.lng()
        const address = place.formatted_address || place.name

        if (mapRef.current) {
            mapRef.current.flyTo({
                center: [lng, lat],
                zoom: 17,
                essential: true
            })
        }

        if (markerRef.current) {
            if (!markerRef.current._map && mapRef.current) {
                markerRef.current.addTo(mapRef.current)
            }
            markerRef.current.setLngLat([lng, lat])
        }

        const locationData = { lat, lng, address }
        setSelectedLocation(locationData)
        setSearchQuery(address)
        setSuggestions([])
        setShowSuggestions(false)

        if (onLocationSelect) {
            onLocationSelect(locationData)
        }
    }

    const handleSearch = async () => {
        const apiKey = import.meta.env.VITE_OLA_MAPS_API_KEY
        if (!searchQuery.trim() || !apiKey) return

        setIsSearching(true)
        try {
            // Using text search or fallback to autocomplete first result
            const response = await fetch(`https://api.olamaps.io/places/v1/autocomplete?input=${encodeURIComponent(searchQuery)}&api_key=${apiKey}`)
            const data = await response.json()

            if (data.predictions && data.predictions[0]) {
                const results = data.predictions
                const place = {
                    name: results[0].structured_formatting?.main_text || results[0].description,
                    formatted_address: results[0].description,
                    geometry: {
                        location: {
                            lat: () => parseFloat(results[0].geometry.location.lat),
                            lng: () => parseFloat(results[0].geometry.location.lng)
                        }
                    }
                }
                handleSelectSuggestion(place)
            }
        } catch (err) {
            console.error('Ola Search Error:', err)
        } finally {
            setIsSearching(false)
        }
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            setShowSuggestions(false)
            handleSearch()
        }
    }

    const getCurrentLocation = () => {
        if (!navigator.geolocation || !mapRef.current) return
        setIsGettingLocation(true)
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords
                mapRef.current.flyTo({
                    center: [longitude, latitude],
                    zoom: 17
                })

                if (markerRef.current) {
                    if (!markerRef.current._map) {
                        markerRef.current.addTo(mapRef.current)
                    }
                    markerRef.current.setLngLat([longitude, latitude])
                }

                const apiKey = import.meta.env.VITE_OLA_MAPS_API_KEY
                if (apiKey) {
                    try {
                        const response = await fetch(`https://api.olamaps.io/places/v1/reverse-geocode?latlng=${latitude},${longitude}&api_key=${apiKey}`)
                        const data = await response.json()
                        const address = (data.results && data.results.length > 0)
                            ? data.results[0].formatted_address
                            : `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`

                        const locationData = { lat: latitude, lng: longitude, address }
                        setSelectedLocation(locationData)
                        setSearchQuery(address)

                        if (onLocationSelect) {
                            onLocationSelect(locationData)
                        }
                    } catch (err) {
                        console.error('Geocoding error:', err)
                    }
                }

                setIsGettingLocation(false)
            },
            () => setIsGettingLocation(false),
            { enableHighAccuracy: true }
        )
    }

    return (
        <div className="space-y-4">
            {mapError && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm font-bold flex items-center gap-3">
                    <i className="fas fa-exclamation-triangle"></i>
                    {mapError}
                </div>
            )}

            <div className="flex gap-2">
                <div className="flex-1 relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 z-10 pointer-events-none">
                        {isSearchingSuggestions ? (
                            <i className="fas fa-spinner fa-spin text-orange-500"></i>
                        ) : (
                            <i className="fas fa-search"></i>
                        )}
                    </div>
                    <input
                        ref={inputRef}
                        type="text"
                        value={searchQuery}
                        onChange={handleSearchInput}
                        onKeyPress={handleKeyPress}
                        onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                        placeholder="Search for hostel address, landmark, or area..."
                        className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-slate-200 focus:border-orange-500 focus:outline-none transition-all bg-white font-bold"
                        disabled={isLoading}
                    />

                    {/* Suggestions Dropdown */}
                    {showSuggestions && suggestions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 z-50 max-h-80 overflow-y-auto">
                            {suggestions.map((place, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handleSelectSuggestion(place)}
                                    className="w-full px-5 py-4 text-left hover:bg-orange-50 flex items-start gap-4 transition-colors border-b last:border-b-0 border-slate-50 group"
                                >
                                    <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-orange-100 flex items-center justify-center flex-shrink-0">
                                        <i className="fas fa-map-marker-alt text-slate-400 group-hover:text-orange-600"></i>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-bold text-slate-900 mb-1">{place.name}</p>
                                        <p className="text-xs text-slate-500 truncate">{place.formatted_address}</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleSearch}
                    disabled={isSearching || isLoading || !searchQuery.trim()}
                    className="px-6 py-4 rounded-2xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold transition-all shadow-lg active:scale-95 flex items-center gap-2"
                >
                    {isSearching ? (
                        <>
                            <i className="fas fa-spinner fa-spin"></i>
                            <span className="hidden sm:inline">Searching...</span>
                        </>
                    ) : (
                        <>
                            <i className="fas fa-search"></i>
                            <span className="hidden sm:inline">Search</span>
                        </>
                    )}
                </button>
            </div>

            <div className="relative">
                <div
                    ref={mapContainerRef}
                    className="w-full h-[400px] md:h-[450px] rounded-2xl border-4 border-white overflow-hidden shadow-2xl bg-slate-100"
                />
                {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 rounded-2xl">
                        <div className="text-center">
                            <i className="fas fa-spinner fa-spin text-4xl text-orange-600 mb-3"></i>
                            <p className="text-sm font-bold text-slate-700">Loading map...</p>
                        </div>
                    </div>
                )}
            </div>

            {selectedLocation && (
                <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl transform transition-all duration-500 hover:scale-[1.01]">
                    <div className="flex items-start gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-orange-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-orange-600/30">
                            <i className="fas fa-location-arrow text-white text-xl"></i>
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Pin Location Confirmed</span>
                            </div>
                            <p className="text-md font-bold text-white mb-3 leading-relaxed">{selectedLocation.address}</p>
                            <div className="flex flex-wrap gap-2">
                                <div className="px-3 py-1.5 bg-white/5 rounded-xl border border-white/10 text-[10px] font-mono text-slate-400">
                                    LAT: {selectedLocation.lat.toFixed(6)}
                                </div>
                                <div className="px-3 py-1.5 bg-white/5 rounded-xl border border-white/10 text-[10px] font-mono text-slate-400">
                                    LNG: {selectedLocation.lng.toFixed(6)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
})

export default MapAddressPicker
