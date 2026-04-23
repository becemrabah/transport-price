import { useState, useRef } from "react";
import {
  GoogleMap,
  useJsApiLoader,
  Autocomplete,
  DirectionsRenderer,
  Marker,
} from "@react-google-maps/api";

const center = { lat: 51.1657, lng: 10.4515 };
const libraries = ["places"];

export default function App() {
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_API_KEY,
    libraries,
  });

  // UI
  const [dark, setDark] = useState(true);
  const [lang, setLang] = useState("de");

  // MAP
  const [pickup, setPickup] = useState(null);
  const [dropoff, setDropoff] = useState(null);

  const [pickupText, setPickupText] = useState("");
  const [dropoffText, setDropoffText] = useState("");

  const [pickMode, setPickMode] = useState("pickup");

  // ROUTE
  const [directions, setDirections] = useState(null);
  const [distance, setDistance] = useState("");
  const [price, setPrice] = useState(null);

  // INPUTS
  const [vehicle, setVehicle] = useState("pkw");
  const [weight, setWeight] = useState("");
  const [volume, setVolume] = useState("");

  const [errors, setErrors] = useState({});

  const mapRef = useRef(null);
  const pickupAutoRef = useRef(null);
  const dropoffAutoRef = useRef(null);

  // 🌍 TRANSLATIONS
  const t = {
    de: {
      pickup: "Abholadresse",
      dropoff: "Zieladresse",
      pickupBtn: "📍 Abholpunkt",
      dropoffBtn: "🎯 Zielpunkt",
      vehicle: "Fahrzeug",
      weight: "Gewicht",
      volume: "Volumen",
      calc: "Preis berechnen",
      reset: "Zurücksetzen",
      distance: "Entfernung",
      required: "Pflichtfeld",
    },
    en: {
      pickup: "Pickup",
      dropoff: "Dropoff",
      pickupBtn: "📍 Pickup point",
      dropoffBtn: "🎯 Dropoff point",
      vehicle: "Vehicle",
      weight: "Weight",
      volume: "Volume",
      calc: "Calculate price",
      reset: "Reset",
      distance: "Distance",
      required: "Required",
    },
  }[lang];

  // MOVE MAP
  const moveMap = (pos) => {
    mapRef.current?.panTo(pos);
    mapRef.current?.setZoom(12);
  };

  // MAP CLICK (pickup/dropoff mode)
  const onMapClick = (e) => {
    const pos = {
      lat: e.latLng.lat(),
      lng: e.latLng.lng(),
    };

    const geocoder = new window.google.maps.Geocoder();

    geocoder.geocode({ location: pos }, (res, status) => {
      if (status === "OK" && res[0]) {
        const addr = res[0].formatted_address;

        if (pickMode === "pickup") {
          setPickup(pos);
          setPickupText(addr);
        } else {
          setDropoff(pos);
          setDropoffText(addr);
        }

        moveMap(pos);
      }
    });
  };

  // AUTOCOMPLETE
  const onPickupChanged = () => {
    const place = pickupAutoRef.current.getPlace();
    if (!place?.geometry) return;

    const pos = {
      lat: place.geometry.location.lat(),
      lng: place.geometry.location.lng(),
    };

    setPickup(pos);
    setPickupText(place.formatted_address);
    moveMap(pos);
  };

  const onDropoffChanged = () => {
    const place = dropoffAutoRef.current.getPlace();
    if (!place?.geometry) return;

    const pos = {
      lat: place.geometry.location.lat(),
      lng: place.geometry.location.lng(),
    };

    setDropoff(pos);
    setDropoffText(place.formatted_address);
    moveMap(pos);
  };

  // VALIDATION
  const validate = () => {
    const err = {};
    if (!pickup) err.pickup = true;
    if (!dropoff) err.dropoff = true;
    if (!weight || Number(weight) < 0) err.weight = true;
    if (!volume || Number(volume) < 0) err.volume = true;

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  // PRICE
  const calcPrice = (km) => {
    const base =
      vehicle === "pkw" ? 15 :
      vehicle === "transporter" ? 28 : 75;

    const per =
      vehicle === "pkw" ? 0.83 :
      vehicle === "transporter" ? 0.95 : 1.79;

    return (base + km * per + weight * 0.5 + volume * 1.2).toFixed(2);
  };

  // ROUTE
  const calculateRoute = () => {
    if (!validate()) return;

    const service = new window.google.maps.DirectionsService();

    service.route(
      {
        origin: pickup,
        destination: dropoff,
        travelMode: window.google.maps.TravelMode.DRIVING,
      },
      (res, status) => {
        if (status === "OK") {
          setDirections(res);

          const km = res.routes[0].legs[0].distance.value / 1000;

          setDistance(res.routes[0].legs[0].distance.text);
          setPrice(calcPrice(km));
        }
      }
    );
  };

  // RESET
  const reset = () => {
    setPickup(null);
    setDropoff(null);
    setPickupText("");
    setDropoffText("");
    setDirections(null);
    setDistance("");
    setPrice(null);
    setWeight("");
    setVolume("");
    setVehicle("pkw");
    setErrors({});
  };

  if (!isLoaded) return <div>Loading...</div>;

  return (
    <div className={dark ? "min-h-screen bg-gray-900 text-white" : "min-h-screen bg-gray-100"}>

      {/* HEADER */}
      <div className="flex justify-between p-3">
        <h1 className="font-bold">🚚 Transport SaaS</h1>

        <div className="flex gap-2">
          <button
            onClick={() => setLang(lang === "de" ? "en" : "de")}
            className="px-2 py-1 text-xs bg-gray-700 rounded"
          >
            {lang.toUpperCase()}
          </button>

          <button
            onClick={() => setDark(!dark)}
            className="px-2 py-1 text-xs bg-blue-600 rounded"
          >
            {dark ? "☀" : "🌙"}
          </button>
        </div>
      </div>

      {/* MAIN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 p-3">

        {/* LEFT CARD */}
        <div className={`p-3 rounded-xl border space-y-2
          ${dark ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200 text-black"}`}>

          {/* MODE BUTTONS */}
          <div className="flex gap-2">
            <button
              onClick={() => setPickMode("pickup")}
              className={`w-1/2 text-xs py-1 rounded ${
                pickMode === "pickup"
                  ? "bg-blue-600 text-white"
                  : dark ? "bg-gray-700" : "bg-gray-200"
              }`}
            >
              {t.pickupBtn}
            </button>

            <button
              onClick={() => setPickMode("dropoff")}
              className={`w-1/2 text-xs py-1 rounded ${
                pickMode === "dropoff"
                  ? "bg-blue-600 text-white"
                  : dark ? "bg-gray-700" : "bg-gray-200"
              }`}
            >
              {t.dropoffBtn}
            </button>
          </div>

          {/* PICKUP */}
          <div>
            <Autocomplete onLoad={(r) => (pickupAutoRef.current = r)} onPlaceChanged={onPickupChanged}>
              <input
                value={pickupText}
                onChange={(e) => setPickupText(e.target.value)}
                placeholder={t.pickup}
                className={`w-full h-8 text-xs px-2 rounded border
                ${errors.pickup ? "border-red-500" : ""}
                ${dark ? "bg-gray-700 text-white border-gray-600" : "bg-white border-gray-300"}`}
              />
            </Autocomplete>
            {errors.pickup && <p className="text-red-500 text-xs">{t.required}</p>}
          </div>

          {/* DROPOFF */}
          <div>
            <Autocomplete onLoad={(r) => (dropoffAutoRef.current = r)} onPlaceChanged={onDropoffChanged}>
              <input
                value={dropoffText}
                onChange={(e) => setDropoffText(e.target.value)}
                placeholder={t.dropoff}
                className={`w-full h-8 text-xs px-2 rounded border
                ${errors.dropoff ? "border-red-500" : ""}
                ${dark ? "bg-gray-700 text-white border-gray-600" : "bg-white border-gray-300"}`}
              />
            </Autocomplete>
            {errors.dropoff && <p className="text-red-500 text-xs">{t.required}</p>}
          </div>

          {/* VEHICLE */}
          <select
            value={vehicle}
            onChange={(e) => setVehicle(e.target.value)}
            className="w-full h-8 text-xs rounded border bg-gray-700 text-white"
          >
            <option value="pkw">PKW</option>
            <option value="transporter">Transporter</option>
            <option value="truck">LKW</option>
          </select>

          {/* WEIGHT + VOLUME */}
          <div className="flex gap-2">
            <input
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder={t.weight}
              className={`w-1/2 h-8 text-xs px-2 rounded border
              ${errors.weight ? "border-red-500" : ""}
              ${dark ? "bg-gray-700 text-white border-gray-600" : "bg-white"}`}
            />

            <input
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              placeholder={t.volume}
              className={`w-1/2 h-8 text-xs px-2 rounded border
              ${errors.volume ? "border-red-500" : ""}
              ${dark ? "bg-gray-700 text-white border-gray-600" : "bg-white"}`}
            />
          </div>

          {/* BUTTONS */}
          <div className="flex gap-2">
            <button
              onClick={calculateRoute}
              className="w-full bg-green-600 text-white text-xs py-1 rounded"
            >
              {t.calc}
            </button>

            <button
              onClick={reset}
              className="w-full bg-gray-600 text-white text-xs py-1 rounded"
            >
              {t.reset}
            </button>
          </div>

          {/* RESULT */}
          <div className="text-center bg-gray-700 rounded p-2">
            <p className="text-xs text-gray-300">
              📍 {t.distance}: {distance}
            </p>
            <p className="text-xl font-bold text-green-400">
              € {price || "0.00"}
            </p>
          </div>

        </div>

        {/* MAP */}
        <div className="lg:col-span-2">
          <GoogleMap
            center={center}
            zoom={6}
            onLoad={(m) => (mapRef.current = m)}
            onClick={onMapClick}
            mapContainerStyle={{ height: "520px", width: "100%", borderRadius: "12px" }}
          >
            {pickup && <Marker position={pickup} />}
            {dropoff && <Marker position={dropoff} />}
            {directions && <DirectionsRenderer directions={directions} />}
          </GoogleMap>
        </div>

      </div>
    </div>
  );
}