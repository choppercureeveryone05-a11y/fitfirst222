import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
  X,
} from 'lucide-react';
import { FavoriteProfessionalRecord, NearbyProfessional } from '../types/repair';

const SERVICE_CATEGORIES = [
  { id: 'all', label: 'All repair services', query: 'repair shop technician' },
  { id: 'mobile', label: 'Mobile repair shops', query: 'mobile phone repair shop' },
  { id: 'laptop', label: 'Laptop & computer', query: 'laptop computer repair technician' },
  { id: 'electronics', label: 'Electronics repair', query: 'electronics repair shop' },
  { id: 'appliance', label: 'Home appliances', query: 'home appliance repair technician' },
  { id: 'electrician', label: 'Electricians', query: 'electrician' },
  { id: 'plumber', label: 'Plumbers', query: 'plumber' },
  { id: 'car', label: 'Car mechanics', query: 'car mechanic repair' },
  { id: 'bike', label: 'Bike mechanics', query: 'motorcycle bicycle mechanic' },
  { id: 'furniture', label: 'Furniture repair', query: 'furniture carpenter repair' },
  { id: 'tailor', label: 'Tailors', query: 'tailor alteration shop' },
  { id: 'shoe', label: 'Shoe repair', query: 'shoe repair cobbler' },
];

interface NearbyViewProps {
  initialQuery?: string;
  defaultCity: string;
  mapsApiKey: string;
  favorites: FavoriteProfessionalRecord[];
  onToggleFavorite: (shop: NearbyProfessional) => Promise<boolean>;
}

type MarkerInstance = NonNullable<ReturnType<typeof useAdvancedMarkerRef>[1]>;

const ShopMarker: React.FC<{
  shop: NearbyProfessional;
  isSelected: boolean;
  onSelect: (shop: NearbyProfessional, marker: MarkerInstance) => void;
}> = ({ shop, isSelected, onSelect }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <AdvancedMarker
      ref={markerRef}
      position={{ lat: shop.lat, lng: shop.lng }}
      zIndex={isSelected ? 1000 : 10}
      onClick={() => {
        if (marker) {
          onSelect(shop, marker);
        }
      }}
    >
      <Pin
        background={isSelected ? '#E85A4F' : '#4C1D95'}
        borderColor={isSelected ? '#991B1B' : '#2E1065'}
        glyphColor="#FFFFFF"
      />
    </AdvancedMarker>
  );
};

export const NearbyView: React.FC<NearbyViewProps> = ({
  initialQuery = '',
  defaultCity,
  mapsApiKey,
  favorites,
  onToggleFavorite,
}) => {
  const [selectedServiceQuery, setSelectedServiceQuery] = useState(
    initialQuery || 'repair shop technician'
  );
  const [manualLocation, setManualLocation] = useState(defaultCity || 'Bengaluru, India');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<string>(
    'Search by city/area or use your device GPS location.'
  );
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [sortBy, setSortBy] = useState<'distance' | 'rating'>('distance');
  const [openNowOnly, setOpenNowOnly] = useState(false);

  const [places, setPlaces] = useState<NearbyProfessional[]>([]);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({
    lat: 12.9716,
    lng: 77.5946,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedShop, setSelectedShop] = useState<NearbyProfessional | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<MarkerInstance | null>(null);
  const [detailShop, setDetailShop] = useState<NearbyProfessional | null>(null);

  const runSearch = useCallback(
    async (opts?: {
      queryOverride?: string;
      latOverride?: number | null;
      lngOverride?: number | null;
      locationTextOverride?: string;
      sortOverride?: 'distance' | 'rating';
      openOverride?: boolean;
    }) => {
      const queryToUse = opts?.queryOverride ?? selectedServiceQuery;
      const latToUse = opts?.latOverride !== undefined ? opts.latOverride : coords?.lat ?? null;
      const lngToUse = opts?.lngOverride !== undefined ? opts.lngOverride : coords?.lng ?? null;
      const locText = opts?.locationTextOverride ?? manualLocation;
      const sortMode = opts?.sortOverride ?? sortBy;
      const openFlag = opts?.openOverride ?? openNowOnly;

      setLoading(true);
      setError(null);
      setSelectedShop(null);
      setSelectedMarker(null);

      try {
        const res = await fetch('/api/places/nearby', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: queryToUse,
            lat: latToUse,
            lng: lngToUse,
            locationText: latToUse === null ? locText : undefined,
            openNow: openFlag,
            sortBy: sortMode,
          }),
        });

        const data = await res.json();
        if (res.status === 429 || data?.quotaExceeded) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          throw new Error('Google Maps Platform daily quota reached.');
        }

        if (!res.ok) {
          throw new Error(data?.error || 'Could not load nearby repair shops.');
        }

        const fetched: NearbyProfessional[] = Array.isArray(data?.places) ? data.places : [];
        setPlaces(fetched);

        if (data?.center?.lat && data?.center?.lng) {
          setMapCenter({ lat: data.center.lat, lng: data.center.lng });
        }
        if (data?.resolvedLocationLabel) {
          setLocationStatus(`Showing results near ${data.resolvedLocationLabel}`);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to fetch repair shops.');
        setPlaces([]);
      } finally {
        setLoading(false);
      }
    },
    [selectedServiceQuery, coords, manualLocation, sortBy, openNowOnly]
  );

  useEffect(() => {
    if (initialQuery) {
      setSelectedServiceQuery(initialQuery);
    }
    runSearch({ queryOverride: initialQuery || selectedServiceQuery });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleUseCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setPermissionDenied(true);
      setLocationStatus('Geolocation is unavailable on this browser. Enter your area manually below.');
      return;
    }

    setLocationStatus('Requesting device GPS location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(nextCoords);
        setMapCenter(nextCoords);
        setPermissionDenied(false);

        try {
          const revRes = await fetch(
            `/api/geocode/reverse?lat=${nextCoords.lat}&lng=${nextCoords.lng}`
          );
          if (revRes.status === 429) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          } else if (revRes.ok) {
            const revData = await revRes.json();
            if (revData?.formattedAddress) {
              setManualLocation(revData.formattedAddress);
              setLocationStatus(`Using GPS: ${revData.formattedAddress}`);
            }
          }
        } catch {
          setLocationStatus(
            `Using GPS coordinates (${nextCoords.lat.toFixed(3)}, ${nextCoords.lng.toFixed(3)})`
          );
        }

        runSearch({
          latOverride: nextCoords.lat,
          lngOverride: nextCoords.lng,
        });
      },
      () => {
        setPermissionDenied(true);
        setCoords(null);
        setLocationStatus(
          'Location permission denied. Enter your city, pincode, or neighbourhood manually.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleManualSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCoords(null);
    runSearch({
      latOverride: null,
      lngOverride: null,
      locationTextOverride: manualLocation,
    });
  };

  const sortedPlaces = useMemo(() => {
    const list = [...places];
    if (sortBy === 'rating') {
      list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    } else {
      list.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    return list;
  }, [places, sortBy]);

  const isFavorite = (placeId: string) =>
    favorites.some((f) => f.placeId === placeId);

  return (
    <div className="space-y-5 pb-8">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-[#1E1633]">
          Nearby Repair Professionals
        </h1>
        <p className="text-sm text-[#5B5273]">
          Real repair shops and technicians powered by Google Maps Platform. Never fabricated.
        </p>
      </div>

      {/* Location & Query Controls */}
      <div className="bg-white rounded-3xl border border-purple-900/10 p-4 sm:p-5 shadow-sm space-y-4">
        <form onSubmit={handleManualSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 flex items-center gap-2 px-3 rounded-xl bg-[#FAF8FF] border border-purple-900/15">
            <MapPin className="w-4 h-4 text-[#E85A4F] shrink-0" />
            <input
              type="text"
              value={manualLocation}
              onChange={(e) => setManualLocation(e.target.value)}
              placeholder="Enter city, area, or pincode..."
              className="w-full min-h-[44px] bg-transparent text-sm text-[#1E1633] focus:outline-none"
            />
          </div>

          <div className="md:col-span-4 flex items-center gap-2 px-3 rounded-xl bg-[#FAF8FF] border border-purple-900/15">
            <Search className="w-4 h-4 text-[#5B5273] shrink-0" />
            <input
              type="text"
              value={selectedServiceQuery}
              onChange={(e) => setSelectedServiceQuery(e.target.value)}
              placeholder="Service (e.g., plumber, laptop repair)"
              className="w-full min-h-[44px] bg-transparent text-sm text-[#1E1633] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold hover:bg-[#3B0764] transition-colors whitespace-nowrap"
            >
              Search Area
            </button>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              title="Use device GPS location"
              aria-label="Use device GPS location"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center hover:bg-[#DDD6FE] transition-colors"
            >
              <LocateFixed className="w-5 h-5" />
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B5273]">
          <span>{locationStatus}</span>
          {permissionDenied && (
            <span className="text-[#C83B2E] font-medium">
              Manual location mode active
            </span>
          )}
        </div>

        {/* Service Category Filter Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {SERVICE_CATEGORIES.map((cat) => {
            const active = selectedServiceQuery.toLowerCase() === cat.query.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedServiceQuery(cat.query);
                  runSearch({ queryOverride: cat.query });
                }}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#4C1D95] text-white'
                    : 'bg-[#FAF8FF] text-[#5B5273] border border-purple-900/10 hover:bg-[#EDE9FE] hover:text-[#4C1D95]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Sort & Open Now Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-purple-900/10">
          <div className="flex items-center gap-1 p-1 bg-[#FAF8FF] rounded-xl border border-purple-900/10">
            <button
              type="button"
              onClick={() => {
                setSortBy('distance');
                runSearch({ sortOverride: 'distance' });
              }}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                sortBy === 'distance' ? 'bg-white text-[#4C1D95] shadow-sm' : 'text-[#5B5273]'
              }`}
            >
              Nearest First
            </button>
            <button
              type="button"
              onClick={() => {
                setSortBy('rating');
                runSearch({ sortOverride: 'rating' });
              }}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                sortBy === 'rating' ? 'bg-white text-[#4C1D95] shadow-sm' : 'text-[#5B5273]'
              }`}
            >
              Highest Rated
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !openNowOnly;
              setOpenNowOnly(next);
              runSearch({ openOverride: next });
            }}
            className={`inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
              openNowOnly
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-[#1E1633] border-purple-900/15 hover:bg-[#FAF8FF]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Open Now Only
          </button>
        </div>
      </div>

      {/* Interactive Map + Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Map Column */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 bg-white rounded-3xl border border-purple-900/10 overflow-hidden shadow-sm">
          {mapsApiKey ? (
            <div className="w-full h-[300px] sm:h-[380px] lg:h-[520px]">
              <APIProvider apiKey={mapsApiKey} language="en" region="IN">
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  center={mapCenter}
                  zoom={13}
                  gestureHandling="greedy"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                >
                  {sortedPlaces
                    .filter((p) => p.lat && p.lng)
                    .map((shop) => (
                      <ShopMarker
                        key={shop.placeId}
                        shop={shop}
                        isSelected={selectedShop?.placeId === shop.placeId}
                        onSelect={(s, marker) => {
                          setSelectedShop(s);
                          setSelectedMarker(marker);
                        }}
                      />
                    ))}

                  {selectedShop && selectedMarker && (
                    <InfoWindow
                      anchor={selectedMarker}
                      onCloseClick={() => {
                        setSelectedShop(null);
                        setSelectedMarker(null);
                      }}
                    >
                      <div className="p-1 max-w-[220px] space-y-1 text-[#1E1633]">
                        <div className="font-bold text-sm">{selectedShop.name}</div>
                        <div className="text-xs text-[#5B5273]">{selectedShop.address}</div>
                        {selectedShop.rating !== null && (
                          <div className="text-xs font-semibold">
                            Rating: {selectedShop.rating} ({selectedShop.userRatingCount ?? 0})
                          </div>
                        )}
                        <a
                          href={selectedShop.directionsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block text-xs font-semibold text-[#4C1D95] underline pt-1"
                        >
                          Open Directions
                        </a>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </APIProvider>
            </div>
          ) : (
            <div className="h-[260px] flex flex-col items-center justify-center p-6 text-center space-y-2 bg-[#EDE9FE]/40">
              <MapPin className="w-8 h-8 text-[#4C1D95]" />
              <p className="text-sm font-semibold text-[#1E1633]">Interactive Map Unavailable</p>
              <p className="text-xs text-[#5B5273]">
                Configure a Google Maps Platform API key to render live map markers.
              </p>
            </div>
          )}
        </div>

        {/* Results List Column */}
        <div className="lg:col-span-7 space-y-3">
          {loading && (
            <div className="bg-white rounded-3xl border border-purple-900/10 p-10 text-center space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#4C1D95] mx-auto" />
              <p className="text-sm text-[#5B5273]">Searching verified nearby repair businesses...</p>
            </div>
          )}

          {!loading && error && (
            <div className="bg-[#FFF1EF] border border-[#E85A4F]/30 rounded-3xl p-6 space-y-2 text-[#6B211B]">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>Could not load nearby services</span>
              </div>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {!loading && !error && sortedPlaces.length === 0 && (
            <div className="bg-white rounded-3xl border border-purple-900/10 p-8 text-center space-y-2">
              <p className="text-base font-bold font-display text-[#1E1633]">No matching repair shops found</p>
              <p className="text-sm text-[#5B5273]">
                Try broadening the service category, turning off "Open Now Only", or entering a larger nearby locality.
              </p>
            </div>
          )}

          {!loading &&
            !error &&
            sortedPlaces.map((shop) => {
              const saved = isFavorite(shop.placeId);
              return (
                <div
                  key={shop.placeId}
                  className="bg-white rounded-3xl border border-purple-900/10 p-5 space-y-3 hover:border-purple-900/25 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B5273]">
                        <span>{shop.serviceCategory}</span>
                        {shop.distanceKm !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num font-semibold text-[#4C1D95]">
                              {shop.distanceKm} km away
                            </span>
                          </>
                        )}
                        {shop.openNow !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={shop.openNow ? 'text-emerald-700 font-semibold' : 'text-[#C83B2E]'}>
                              {shop.openNow ? 'Open now' : 'Closed now'}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="text-lg font-bold font-display text-[#1E1633]">{shop.name}</h2>
                      <p className="text-xs sm:text-sm text-[#5B5273]">{shop.address}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(shop)}
                      aria-label={saved ? 'Remove from favourites' : 'Save favourite shop'}
                      className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center border transition-colors shrink-0 ${
                        saved
                          ? 'bg-[#4C1D95] text-white border-[#4C1D95]'
                          : 'bg-[#FAF8FF] text-[#4C1D95] border-purple-900/10 hover:bg-[#EDE9FE]'
                      }`}
                    >
                      {saved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Rating & Hours summary */}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#5B5273]">
                    {shop.rating !== null ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1E1633] font-mono-num">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {shop.rating.toFixed(1)}
                        {shop.userRatingCount !== null && (
                          <span className="font-normal text-[#5B5273]">
                            ({shop.userRatingCount})
                          </span>
                        )}
                      </span>
                    ) : (
                      <span>No ratings listed</span>
                    )}

                    {shop.phone && <span className="font-mono-num">{shop.phone}</span>}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {shop.phone && (
                      <a
                        href={`tel:${shop.phone}`}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#4C1D95] text-white text-xs font-semibold hover:bg-[#3B0764] transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Call
                      </a>
                    )}
                    <a
                      href={shop.directionsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold hover:bg-[#DDD6FE] transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Directions
                    </a>
                    {shop.websiteUri && (
                      <a
                        href={shop.websiteUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FAF8FF] border border-purple-900/10 text-[#1E1633] text-xs font-semibold hover:bg-[#EDE9FE]/50 transition-colors"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        Website
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDetailShop(shop);
                        setMapCenter({ lat: shop.lat, lng: shop.lng });
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FAF8FF] border border-purple-900/10 text-[#1E1633] text-xs font-semibold hover:bg-[#EDE9FE]/50 transition-colors"
                    >
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Business Details Modal / Sheet */}
      {detailShop && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetailShop(null)}
        >
          <div
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-6 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-purple-900/20 rounded-full mx-auto sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#6D28D9]">{detailShop.serviceCategory}</div>
                <h2 className="text-xl font-bold font-display text-[#1E1633] mt-0.5">{detailShop.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailShop(null)}
                aria-label="Close business details"
                className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-[#5B5273] hover:bg-[#EDE9FE]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-sm text-[#1E1633]">
              <p>{detailShop.address}</p>
              {detailShop.distanceKm !== null && (
                <p className="font-mono-num text-xs text-[#4C1D95] font-semibold">
                  Distance: {detailShop.distanceKm} km from selected point
                </p>
              )}
              {detailShop.rating !== null && (
                <p className="text-xs font-mono-num">
                  Customer Rating: {detailShop.rating.toFixed(1)} / 5 ({detailShop.userRatingCount ?? 0} reviews)
                </p>
              )}
            </div>

            {detailShop.openingHoursText.length > 0 && (
              <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-900/10 space-y-1.5">
                <div className="text-xs font-bold text-[#1E1633]">Opening Hours</div>
                <ul className="text-xs text-[#5B5273] space-y-1">
                  {detailShop.openingHoursText.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              {detailShop.phone && (
                <a
                  href={`tel:${detailShop.phone}`}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#4C1D95] text-white text-sm font-semibold"
                >
                  <Phone className="w-4 h-4" />
                  Call {detailShop.phone}
                </a>
              )}
              <a
                href={detailShop.directionsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-sm font-semibold"
              >
                <Navigation className="w-4 h-4" />
                Google Maps Directions
              </a>
              <a
                href={detailShop.googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-[#1E1633] text-sm font-semibold"
              >
                <ExternalLink className="w-4 h-4" />
                View Listing
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
