
// ============================================
// KHUMBULA - LOCATION
// ============================================

// HTML elements
const refreshButton = document.getElementById("refresh-location");
const shareButton = document.getElementById("share-location");

const statusTitle = document.getElementById("location-status-title");
const statusMessage = document.getElementById("location-status-message");
const statusDot = document.getElementById("status-dot");

// Current coordinates
let currentLatitude = null;
let currentLongitude = null;

// Map variables
let map = null;
let locationMarker = null;
let accuracyCircle = null;


// ============================================
// INITIALISE MAP
// ============================================

function initialiseMap() {

    if (map) return;

    // Initial map view: South Africa
    map = L.map("map").setView([-29.0, 24.0], 5);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(map);
}


// ============================================
// UPDATE STATUS
// ============================================

function updateStatus(title, message, active = false) {

    statusTitle.textContent = title;
    statusMessage.textContent = message;

    statusDot.classList.toggle("active", active);
}


// ============================================
// GET CURRENT LOCATION
// ============================================

function getCurrentLocation() {

    if (!navigator.geolocation) {

        updateStatus(
            "Location unavailable",
            "Your browser does not support location services."
        );

        return;
    }

    updateStatus(
        "Finding your location...",
        "Please allow location access when your browser asks."
    );

    refreshButton.disabled = true;
    refreshButton.textContent = "Finding location...";

    navigator.geolocation.getCurrentPosition(

        // SUCCESS
        function (position) {

            currentLatitude = position.coords.latitude;
            currentLongitude = position.coords.longitude;

            const accuracy = Math.round(position.coords.accuracy);

            showLocationOnMap(
                currentLatitude,
                currentLongitude,
                accuracy
            );

            updateStatus(
                "Your location is available",
                `Location accuracy: approximately ${accuracy} metres`,
                true
            );

            shareButton.disabled = false;
            refreshButton.disabled = false;
            refreshButton.textContent = "Refresh location";
        },

        // ERROR
        function (error) {

            let message = "Unable to find your location.";

            switch (error.code) {

                case error.PERMISSION_DENIED:
                    message = "Location permission was denied. Please allow it in your browser settings.";
                    break;

                case error.POSITION_UNAVAILABLE:
                    message = "Your current position is unavailable. Please try again.";
                    break;

                case error.TIMEOUT:
                    message = "The location request took too long. Please try again.";
                    break;
            }

            updateStatus("Location not available", message);

            refreshButton.disabled = false;
            refreshButton.textContent = "Try again";
        },

        // OPTIONS
        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}


// ============================================
// SHOW LOCATION ON MAP
// ============================================

function showLocationOnMap(latitude, longitude, accuracy) {

    initialiseMap();

    const coordinates = [latitude, longitude];

    // Move map to the user's position
    map.setView(coordinates, 16);

    // Remove previous marker
    if (locationMarker) {
        map.removeLayer(locationMarker);
    }

    // Remove previous accuracy circle
    if (accuracyCircle) {
        map.removeLayer(accuracyCircle);
    }

    // Custom location marker
    const customIcon = L.divIcon({

        className: "khumbula-location-marker",

        html: `
            <div style="
                width: 24px;
                height: 24px;
                background: #C77B4D;
                border: 4px solid #FFF8EF;
                border-radius: 50%;
                box-shadow: 0 2px 12px rgba(0,0,0,0.3);
            "></div>
        `,

        iconSize: [24, 24],
        iconAnchor: [12, 12]
    });

    // Add marker
    locationMarker = L.marker(coordinates, {
        icon: customIcon
    }).addTo(map);

    locationMarker.bindPopup(
        "<strong>You are here</strong><br>KHUMBULA location"
    ).openPopup();

    // Show estimated accuracy area
    accuracyCircle = L.circle(coordinates, {
        radius: accuracy,
        color: "#294832",
        fillColor: "#85845B",
        fillOpacity: 0.12,
        weight: 1
    }).addTo(map);

    // Make sure map displays correctly
    setTimeout(() => {
        map.invalidateSize();
    }, 200);
}


// ============================================
// SHARE LOCATION
// ============================================

async function shareCurrentLocation() {

    if (
        currentLatitude === null ||
        currentLongitude === null
    ) {

        updateStatus(
            "Location required",
            "Find your location before trying to share it."
        );

        return;
    }

    const mapsLink =
        `https://www.google.com/maps?q=${currentLatitude},${currentLongitude}`;

    const shareText =
        `Here is my current location. You can find me here: ${mapsLink}`;

    // Use the device's native sharing menu when available
    if (navigator.share) {

        try {

            await navigator.share({
                title: "My KHUMBULA Location",
                text: "Here is my current location.",
                url: mapsLink
            });

        } catch (error) {

            if (error.name !== "AbortError") {
                console.error("Sharing failed:", error);
                await copyLocationLink(mapsLink);
            }
        }

    } else {

        await copyLocationLink(mapsLink);
    }
}


// ============================================
// COPY LOCATION LINK
// ============================================

async function copyLocationLink(link) {

    try {

        await navigator.clipboard.writeText(link);

        alert(
            "Your location link has been copied. You can now paste it into WhatsApp or a message."
        );

    } catch (error) {

        // Fallback for browsers without clipboard access
        window.prompt(
            "Copy your location link:",
            link
        );
    }
}


// ============================================
// BUTTON EVENTS
// ============================================

refreshButton.addEventListener("click", getCurrentLocation);

shareButton.addEventListener("click", shareCurrentLocation);


// ============================================
// START
// ============================================

initialiseMap();
