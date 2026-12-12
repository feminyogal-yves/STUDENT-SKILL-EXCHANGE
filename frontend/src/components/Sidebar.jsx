import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navigationLinks = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "My Profile", path: "/profile"},
    { name: "My Skills", path: "/my-skills"},
    { name: "Find Skills", path: "/find-skills"},
    { name: "Exchange Requests", path: "/exchange-requests"},
    { name: "Sessions", path: "/sessions"},
    { name: "Messages", path: "/messages"},
    { name: "Reviews", path: "/reviews"},

];

function Sidebar() {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <aside className="sidebar">

            <div className="sidebar-logo">
               
                <div>
                    <h2>SkillExchange</h2>
                    <span>Student Community</span>
                </div>
            </div>

            <div className="sidebar-section-title">
                MENU
            </div>

            <nav className="sidebar-navigation">
                {navigationLinks.map((link) => (
                    <NavLink
                        key={link.path}
                        to={link.path}
                        className={({ isActive }) =>
                            `sidebar-link ${isActive ? "active" : ""}`
                        }
                    >
                        <span className="sidebar-icon">
                            {link.icon}
                        </span>

                        <span>{link.name}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-bottom">
                <button
                    className="logout-button"
                    onClick={handleLogout}
            >
                    Logout
                </button>

               
            </div>

        </aside>
    );
}

export default Sidebar;