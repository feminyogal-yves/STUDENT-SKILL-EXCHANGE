import { useLocation } from "react-router-dom";

function PlaceholderPage() {
    const location = useLocation();

    const pageName = location.pathname
        .split("/")
        .filter(Boolean)
        .pop()
        .replaceAll("-", " ");

    const formattedName = pageName
        .split(" ")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");

    return (
        <div className="dashboard-card">
            <h2>{formattedName}</h2>

            <p style={{ marginTop: "12px", color: "#897E73" }}>
                This section will be implemented in the next development steps.
            </p>
        </div>
    );
}

export default PlaceholderPage;