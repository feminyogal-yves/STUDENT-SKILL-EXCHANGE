import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Sidebar from "./Sidebar";
import "./StudentLayout.css";

const pageTitles = {
    "/dashboard": "Dashboard",
    "/profile": "My Profile",
    "/my-skills": "My Skills",
    "/find-skills": "Find Skills",
    "/exchange-requests": "Exchange Requests",
    "/sessions": "Sessions",
    "/messages": "Messages",
    "/reviews": "Reviews",
    "/settings": "Settings",
};

function StudentLayout() {
    const { user } = useAuth();
    const location = useLocation();

    const pageTitle = pageTitles[location.pathname] || "Student Portal";

    const initials = user?.full_name
        ? user.full_name
            .split(" ")
            .map((name) => name[0])
            .join("")
            .substring(0, 2)
            .toUpperCase()
        : "ST";

    return (
        <div className="student-layout">

            <Sidebar />

            <main className="main-content">

                <header className="topbar">

                    <div>
                        <h2>{pageTitle}</h2>
                        <p>Welcome to your student workspace.</p>
                    </div>

                    <div className="topbar-profile">

                        <div className="profile-initials">
                            {initials}
                        </div>

                        <div className="topbar-user">
                            <strong>{user?.full_name || user?.username}</strong>
                            <span>Student</span>
                        </div>

                    </div>

                </header>

                <div className="page-content">
                    <Outlet />
                </div>

            </main>

        </div>
    );
}

export default StudentLayout;