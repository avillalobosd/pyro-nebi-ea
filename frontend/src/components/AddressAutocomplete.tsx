import { useState, useRef, useEffect } from 'react';
import usePlacesAutocomplete, { getGeocode, getLatLng } from 'use-places-autocomplete';
import { useJsApiLoader } from '@react-google-maps/api';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Search, MapPin } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const libraries: ("places")[] = ["places"];

interface AddressAutocompleteProps {
    onSelectAddress: (address: {
        road?: string;
        house_number?: string;
        suburb?: string;
        city?: string;
        postcode?: string;
        full_display_name?: string;
        lat?: number;
        lon?: number;
    }) => void;
}

export default function AddressAutocomplete({ onSelectAddress }: AddressAutocompleteProps) {
    const { isLoaded, loadError } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
        libraries: libraries
    });

    // Add state for auth error
    const [authError, setAuthError] = useState(false);

    // Handle Auth Failures (e.g. Referer restrictions)
    useEffect(() => {
        // @ts-ignore
        window.gm_authFailure = () => {
            setAuthError(true);
        };
    }, []);

    if (loadError) return <div className="text-red-500 text-xs">Error cargando Maps: {loadError.message}</div>;
    if (authError) return <div className="text-red-400 text-xs p-2 bg-red-900/20 border border-red-900/50 rounded">Error de permisos: Google Maps bloqueó la conexión. Verifica las restricciones de 'Referrer' o espera unos minutos si acabas de actualizarlas.</div>;
    if (!isLoaded) return <div className="text-white text-xs">Cargando Google Maps...</div>;

    return <SearchInput onSelectAddress={onSelectAddress} />;
    if (!isLoaded) return <div className="text-white text-xs">Cargando Google Maps...</div>;

    return <SearchInput onSelectAddress={onSelectAddress} />;
}

function SearchInput({ onSelectAddress }: AddressAutocompleteProps) {
    const {
        ready,
        value,
        suggestions: { status, data },
        setValue,
        clearSuggestions,
    } = usePlacesAutocomplete({
        requestOptions: {
            componentRestrictions: { country: 'mx' }, // Restrict to Mexico
            language: 'es'
        },
        debounce: 300,
    });

    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [wrapperRef]);

    const handleSelect = async (place_id: string, description: string) => {
        setValue(description, false);
        clearSuggestions();
        setIsOpen(false);

        try {
            const results = await getGeocode({ placeId: place_id });
            const { lat, lng } = await getLatLng(results[0]);

            // Extract components
            const components = results[0].address_components;
            const getComponent = (type: string) => components.find(c => c.types.includes(type))?.long_name || '';

            onSelectAddress({
                road: getComponent('route'),
                house_number: getComponent('street_number'),
                suburb: getComponent('sublocality') || getComponent('sublocality_level_1') || getComponent('neighborhood'),
                city: getComponent('locality') || getComponent('administrative_area_level_2'), // Municipality usually level 2 in MX
                postcode: getComponent('postal_code'),
                full_display_name: description,
                lat: lat,
                lon: lng
            });

        } catch (error) {
            console.error("Error: ", error);
        }
    };

    return (
        <div className="relative w-full" ref={wrapperRef}>
            <Label className="text-slate-300 mb-2 block">Buscar Dirección (Google Maps)</Label>
            <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <Input
                    type="text"
                    disabled={!ready}
                    value={value}
                    onChange={(e) => {
                        setValue(e.target.value);
                        setIsOpen(true);
                    }}
                    placeholder={ready ? "Busca calle y número..." : "Iniciando buscador..."}
                    className="pl-9 bg-slate-800/80 border-slate-700 text-white focus:border-orange-500"
                />
            </div>

            {isOpen && status === "OK" && (
                <Card className="absolute z-50 w-full mt-1 bg-slate-800 border-slate-700 shadow-xl max-h-60 overflow-y-auto">
                    <CardContent className="p-0">
                        {data.map(({ place_id, description, structured_formatting }) => (
                            <button
                                key={place_id}
                                type="button"
                                onClick={() => handleSelect(place_id, description)}
                                className="w-full text-left px-4 py-3 hover:bg-slate-700/50 border-b border-slate-700/50 last:border-0 transition-colors flex items-start gap-2"
                            >
                                <MapPin className="h-4 w-4 text-orange-500 mt-1 shrink-0" />
                                <div>
                                    <p className="text-sm text-slate-200 font-medium line-clamp-1">{structured_formatting.main_text}</p>
                                    <p className="text-xs text-slate-400 line-clamp-2">{structured_formatting.secondary_text}</p>
                                </div>
                            </button>
                        ))}
                    </CardContent>
                </Card>
            )}

            {/* DEBUG INFO - REMOVE AFTER FIXING */}
            <div className="mt-1 text-[10px] text-slate-500 font-mono bg-slate-900/50 p-1 rounded">
                DEBUG: Ready: {ready ? 'YES' : 'NO'} | Status: {status} | Results: {data.length} | Key: {import.meta.env.VITE_GOOGLE_MAPS_API_KEY ? 'Present' : 'Missing'}
            </div>
        </div>
    );
}
