import { useState, useEffect, useMemo } from 'react';
import { GoogleMap, useJsApiLoader, MarkerF, InfoWindowF, CircleF } from '@react-google-maps/api';
import { api } from '../lib/api';
import { Issue, ZoneRiskSignal } from '../types';
import { AlertTriangle, ThumbsUp, ThumbsDown, Layers } from 'lucide-react';

const getSeverityColor = (severity: number) => {
    switch(severity) {
        case 5: return '#f43f5e'; // rose-500
        case 4: return '#f59e0b'; // amber-500
        case 3: return '#f59e0b'; // amber-500
        case 2: return '#10b981'; // emerald-500
        default: return '#10b981'; // emerald-500
    }
};

const svgMarker = (color: string, isCluster: boolean) => {
    const border = isCluster ? '#a855f7' : '#0F0F12';
    return `data:image/svg+xml;base64,${btoa(
        `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><circle cx="10" cy="10" r="8" fill="${color}" stroke="${border}" stroke-width="2"/></svg>`
    )}`;
};

const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#0A0A0B" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0A0A0B" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#746855" }] },
  { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#d59563" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1F2937" }] },
  { featureType: "poi.park", elementType: "labels.text.fill", stylers: [{ color: "#6b9a76" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1e1e24" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#212a37" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#9ca5b3" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#2d2d35" }] },
  { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#1f2835" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#f3d19c" }] },
  { featureType: "transit", elementType: "geometry", stylers: [{ color: "#2f3948" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#000000" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#515c6d" }] },
  { featureType: "water", elementType: "labels.text.stroke", stylers: [{ color: "#17263c" }] },
];

function MapInner({ apiKey }: { apiKey: string }) {
    const { isLoaded } = useJsApiLoader({ googleMapsApiKey: apiKey });
    
    const [issues, setIssues] = useState<Issue[]>([]);
    const [zones, setZones] = useState<ZoneRiskSignal[]>([]);
    const [activeMarkerId, setActiveMarkerId] = useState<string | null>(null);
    const [activeZoneId, setActiveZoneId] = useState<string | null>(null);

    const loadData = () => {
        Promise.all([api.getIssues(), api.getStats()]).then(([issues, stats]) => {
            setIssues(issues);
            setZones(stats.zoneRiskSignals);
        });
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleVerify = async (id: string, vote: boolean) => {
        await api.verifyIssue(id, vote);
        loadData(); // Re-fetch to show new score
    };

    const heatmapCells = zones.map(z => {
        const [latStr, lngStr] = z.geoCellId.split('_');
        return { id: z.id, lat: parseFloat(latStr), lng: parseFloat(lngStr), category: z.category, count: z.reportCount };
    });

    const displayIssues = (() => {
        const groups = new Map<string, Issue & { mergedCount: number }>();
        const standalone: (Issue & { mergedCount: number })[] = [];
        
        for (const i of issues) {
            if (i.clusterId) {
                if (!groups.has(i.clusterId)) {
                    groups.set(i.clusterId, { ...i, mergedCount: 0 });
                } else {
                    groups.get(i.clusterId)!.mergedCount++;
                }
            } else {
                standalone.push({ ...i, mergedCount: 0 });
            }
        }
        return [...standalone, ...Array.from(groups.values())];
    })();

    if (!isLoaded) return <div className="p-4 text-center text-slate-500">Loading map...</div>;

    return (
        <div className="h-full w-full relative">
            <GoogleMap
                center={{ lat: 28.6139, lng: 77.2090 }}
                zoom={14}
                mapContainerStyle={{ height: '100%', width: '100%' }}
                options={{ styles: darkMapStyle, disableDefaultUI: false }}
            >
                {heatmapCells.map((cell, i) => (
                    <CircleF
                        key={i}
                        center={{ lat: cell.lat, lng: cell.lng }}
                        radius={500}
                        options={{ strokeColor: 'transparent', fillColor: '#f59e0b', fillOpacity: 0.15 }}
                        onClick={() => {
                            setActiveZoneId(cell.id);
                            setActiveMarkerId(null);
                        }}
                    />
                ))}

                {heatmapCells.map((cell, i) => activeZoneId === cell.id ? (
                    <InfoWindowF
                        key={`info-${i}`}
                        position={{ lat: cell.lat, lng: cell.lng }}
                        onCloseClick={() => setActiveZoneId(null)}
                    >
                        <div className="p-1 min-w-[150px] text-slate-800">
                            <strong>Hotspot Alert: {cell.category}</strong><br/>
                            {cell.count} reports in the last 60 days
                        </div>
                    </InfoWindowF>
                ) : null)}

                {displayIssues.map(issue => (
                    <MarkerF 
                        key={issue.id} 
                        position={{ lat: issue.lat, lng: issue.lng }}
                        icon={{
                            url: svgMarker(getSeverityColor(issue.severity), issue.mergedCount > 0),
                            scaledSize: new window.google.maps.Size(20, 20),
                            anchor: new window.google.maps.Point(10, 10)
                        }}
                        onClick={() => {
                            setActiveMarkerId(issue.id);
                            setActiveZoneId(null);
                        }}
                    >
                        {activeMarkerId === issue.id && (
                            <InfoWindowF onCloseClick={() => setActiveMarkerId(null)}>
                                <div className="p-1 min-w-[200px] text-white bg-[#0F0F12] -m-3 rounded border-0" style={{ maxWidth: 220 }}>
                                    <h3 className="font-bold text-xs tracking-[0.2em] uppercase text-indigo-400 mb-2">{issue.category}</h3>
                                    <p className="text-xs text-slate-300 mb-3 truncate font-medium">"{issue.description}"</p>
                                    
                                    {issue.mergedCount > 0 && (
                                        <div className="flex items-center text-purple-400 text-[10px] uppercase tracking-widest font-bold mb-3 bg-purple-500/10 p-1.5 rounded border border-purple-500/20">
                                            <Layers className="w-3 h-3 mr-1 shrink-0" /> {issue.mergedCount} confirmed report{issue.mergedCount > 1 ? 's' : ''} merged into this issue
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-2 text-[10px] uppercase font-bold tracking-widest mb-3">
                                        <div className="bg-[#1A1A1F] border border-slate-800 p-1.5 rounded text-center">
                                            <span className="text-slate-500 block mb-0.5 text-[8px]">Severity</span>
                                            <span className={issue.severity >= 4 ? 'text-rose-500' : 'text-emerald-400'}>{issue.severity}/5</span>
                                        </div>
                                        <div className="bg-[#1A1A1F] border border-slate-800 p-1.5 rounded text-center">
                                            <span className="text-slate-500 block mb-0.5 text-[8px]">Status</span>
                                            <span className="text-slate-300">{issue.status}</span>
                                        </div>
                                    </div>
                                    {issue.recurrenceFlag && (
                                        <div className="flex items-center text-amber-500 text-[10px] uppercase tracking-widest font-bold mb-3 bg-amber-500/10 p-1.5 rounded border border-amber-500/20">
                                            <AlertTriangle className="w-3 h-3 mr-1 shrink-0" /> Persistent Hotspot
                                        </div>
                                    )}
                                    <div className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-500 mb-3 flex items-center justify-between border-t border-slate-800 pt-3">
                                        <span>
                                            Trust Score: <span className={issue.verifiedScore < 0 ? 'text-rose-500 font-bold' : issue.verifiedScore > 0 ? 'text-emerald-400 font-bold' : 'text-slate-300'}>{issue.verifiedScore.toFixed(2)}</span>
                                        </span>
                                        {issue.verifiedScore < 0 && <span className="text-rose-500 border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 rounded">Disputed</span>}
                                    </div>

                                    <div className="flex gap-2 mt-2">
                                        <button onClick={() => handleVerify(issue.id, true)} className="flex-1 bg-[#1A1A1F] border border-slate-700 text-emerald-400 p-1.5 rounded flex justify-center items-center text-[10px] uppercase tracking-widest font-bold hover:bg-[#25252b] transition-colors">
                                            <ThumbsUp className="w-3 h-3 mr-1" /> Confirm
                                        </button>
                                        <button onClick={() => handleVerify(issue.id, false)} className="flex-1 bg-[#1A1A1F] border border-slate-700 text-rose-500 p-1.5 rounded flex justify-center items-center text-[10px] uppercase tracking-widest font-bold hover:bg-[#25252b] transition-colors">
                                            <ThumbsDown className="w-3 h-3 mr-1" /> Dispute
                                        </button>
                                    </div>
                                </div>
                            </InfoWindowF>
                        )}
                    </MarkerF>
                ))}
            </GoogleMap>

            <div className="absolute top-4 right-4 bg-[#0F0F12] border border-slate-800 p-4 rounded-lg shadow-xl z-[400] text-[10px] uppercase tracking-widest font-bold text-slate-300 hidden md:block">
                <h4 className="border-b border-slate-800 pb-2 mb-3 text-white">Severity Legend</h4>
                <div className="space-y-2">
                    <div className="flex items-center gap-3"><div className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]"></div> Critical (5)</div>
                    <div className="flex items-center gap-3"><div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b]"></div> High (4)</div>
                    <div className="flex items-center gap-3"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]"></div> Low/Med (≤3)</div>
                    <div className="flex items-center gap-3 mt-4 pt-3 border-t border-slate-800"><div className="w-2.5 h-2.5 rounded-full border-2 border-purple-500 relative"><div className="absolute inset-0 bg-emerald-500 rounded-full scale-[0.6]"></div></div> Clustered Set</div>
                </div>
            </div>
            
            <style>{`
                /* Customize Google Maps InfoWindow */
                .gm-style-iw {
                    background-color: #0F0F12 !important;
                    border: 1px solid #1F2937 !important;
                    border-radius: 0.5rem !important;
                    padding: 0.75rem !important;
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.5) !important;
                }
                .gm-style-iw-tc::after {
                    background: #0F0F12 !important;
                }
                .gm-style-iw-d {
                    overflow: hidden !important;
                }
                .gm-ui-hover-effect {
                    filter: invert(1);
                    opacity: 0.8 !important;
                }
            `}</style>
        </div>
    );
}

export function MapView() {
    const [apiKey, setApiKey] = useState<string | null>(null);
    const [authFailed, setAuthFailed] = useState(false);

    useEffect(() => {
        api.getConfig().then(config => setApiKey(config.mapsApiKey));
        // Catch Google Maps auth failures globally
        (window as any).gm_authFailure = () => {
            setAuthFailed(true);
        };
        
        return () => {
            delete (window as any).gm_authFailure;
        };
    }, []);

    if (apiKey === null) return <div className="p-4 text-center text-slate-500">Loading map...</div>;
    
    if (authFailed) {
        return (
            <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center bg-[#0F0F12]">
                <div className="text-rose-500 mb-4 text-lg">Google Maps API Error</div>
                <div className="text-slate-400 text-sm max-w-md mb-4">
                    The provided API key is either invalid or does not have the <strong>Maps JavaScript API</strong> enabled.
                </div>
                <div className="text-slate-500 text-xs">
                    Please ensure the Maps JavaScript API is enabled in your Google Cloud Console for this API key.
                </div>
            </div>
        );
    }
    
    if (!apiKey || apiKey === 'MY_MAPS_API_KEY') {
        return (
            <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center bg-[#0F0F12]">
                <div className="text-slate-500 mb-4">MAPS_API_KEY is missing.</div>
                <div className="text-slate-400 text-sm max-w-md">
                    Please configure your Google Maps API key in the AI Studio Secrets panel or your local environment to view the map.
                </div>
            </div>
        );
    }

    return <MapInner apiKey={apiKey} />;
}
