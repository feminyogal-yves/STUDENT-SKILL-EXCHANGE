import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import "./Dashboard.css";

function getResults(response) {
    const data = response?.data;

    if (Array.isArray(data)) {
        return data;
    }

    if (Array.isArray(data?.results)) {
        return data.results;
    }

    return [];
}

function Dashboard() {
    const { user } = useAuth();

    const [dashboardData, setDashboardData] = useState({
        skills: [],
        requests: [],
        sessions: [],
        messages: [],
    });

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            const results = await Promise.allSettled([
                api.get("student-skills/"),
                api.get("exchange-requests/"),
                api.get("sessions/"),
                api.get("messages/"),
            ]);

            results.forEach((result, index) => {
                if (result.status === "rejected") {
                    console.error(
                        `Dashboard request ${index + 1} failed:`,
                        result.reason
                    );
                }
            });

            setDashboardData({
                skills: results[0].status === "fulfilled"
                    ? getResults(results[0].value)
                    : [],

                requests: results[1].status === "fulfilled"
                    ? getResults(results[1].value)
                    : [],

                sessions: results[2].status === "fulfilled"
                    ? getResults(results[2].value)
                    : [],

                messages: results[3].status === "fulfilled"
                    ? getResults(results[3].value)
                    : [],
            });

            setLoading(false);
        };

        fetchDashboardData();
    }, []);

    const offeredSkills = dashboardData.skills.filter(
        (item) => item.skill_type === "offered"
    );

    const wantedSkills = dashboardData.skills.filter(
        (item) => item.skill_type === "wanted"
    );

    const pendingRequests = dashboardData.requests.filter(
        (item) => item.status === "pending"
    );

    const upcomingSessions = dashboardData.sessions.filter(
        (item) => item.status === "scheduled"
    );

    const recentMessages = [...dashboardData.messages]
        .sort(
            (a, b) =>
                new Date(b.created_at) - new Date(a.created_at)
        )
        .slice(0, 4);

    const firstName = user?.full_name
        ? user.full_name.split(" ")[0]
        : user?.username;

    if (loading) {
        return (
            <div className="dashboard-loading">
                Loading your dashboard...
            </div>
        );
    }

    return (
        <div className="dashboard">

            {/* Welcome section */}

            <section className="welcome-section">

                <div>
                    <span className="welcome-label">
                        STUDENT DASHBOARD
                    </span>

                    <h1>
                        Welcome back, {firstName}!
                    </h1>

                    <p>
                        Connect with fellow students, share your knowledge,
                        and discover new skills.
                    </p>
                </div>

            </section>


            {/* Statistics */}

            <section className="statistics-grid">

                <div className="stat-card">

                    <div>
                        <p>Skills Offered</p>
                        <h2>{offeredSkills.length}</h2>
                    </div>
                </div>

                <div className="stat-card">
                    <div>
                        <p>Skills Wanted</p>
                        <h2>{wantedSkills.length}</h2>
                    </div>
                </div>

                <div className="stat-card">
                    <div>
                        <p>Pending Requests</p>
                        <h2>{pendingRequests.length}</h2>
                    </div>
                </div>

                <div className="stat-card">

                    <div>
                        <p>Upcoming Sessions</p>
                        <h2>{upcomingSessions.length}</h2>
                    </div>
                </div>

            </section>


            {/* Main dashboard content */}

            <section className="dashboard-grid">

                {/* Skills offered */}

                <div className="dashboard-card">

                    <div className="card-heading">
                        <div>
                            <h3>Skills I'm Offering</h3>
                            <p>Knowledge you can share with others.</p>
                        </div>

                        <span className="card-count">
                            {offeredSkills.length}
                        </span>
                    </div>

                    {offeredSkills.length > 0 ? (
                        <div className="skill-list">
                            {offeredSkills.slice(0, 5).map((item) => (
                                <div
                                    className="skill-item"
                                    key={item.id}
                                >
                                    <div>
                                        <strong>
                                            {item.skill?.name || "Skill"}
                                        </strong>

                                        <span>
                                            {item.skill?.category || ""}
                                        </span>
                                    </div>

                                    <span className="skill-badge">
                                        Offered
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                        
                            <p>You haven't added any offered skills yet.</p>
                        </div>
                    )}

                </div>


                {/* Skills wanted */}

                <div className="dashboard-card">

                    <div className="card-heading">
                        <div>
                            <h3>Skills I Want to Learn</h3>
                            <p>Discover what you can learn from others.</p>
                        </div>

                        <span className="card-count">
                            {wantedSkills.length}
                        </span>
                    </div>

                    {wantedSkills.length > 0 ? (
                        <div className="skill-list">
                            {wantedSkills.slice(0, 5).map((item) => (
                                <div
                                    className="skill-item"
                                    key={item.id}
                                >
                                    <div>
                                        <strong>
                                            {item.skill?.name || "Skill"}
                                        </strong>

                                        <span>
                                            {item.skill?.category || ""}
                                        </span>
                                    </div>

                                    <span className="wanted-badge">
                                        Wanted
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <p>You haven't added any wanted skills yet.</p>
                        </div>
                    )}

                </div>


                {/* Exchange requests */}

                <div className="dashboard-card">

                    <div className="card-heading">
                        <div>
                            <h3>Exchange Requests</h3>
                            <p>Requests awaiting your attention.</p>
                        </div>
                    </div>

                    {pendingRequests.length > 0 ? (
                        <div className="request-list">
                            {pendingRequests.slice(0, 4).map((request) => (
                                <div
                                    className="request-item"
                                    key={request.id}
                                >
                                    <div className="request-avatar">
                                        {request.requester_name?.[0] || "S"}
                                    </div>

                                    <div className="request-details">
                                        <strong>
                                            {request.requester_name || "Student"}
                                        </strong>

                                        <span>
                                            Exchange request
                                        </span>
                                    </div>

                                    <span className="pending-badge">
                                        Pending
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <p>You don't have any pending requests.</p>
                        </div>
                    )}

                </div>


                {/* Upcoming sessions */}

                <div className="dashboard-card">

                    <div className="card-heading">
                        <div>
                            <h3>Upcoming Sessions</h3>
                            <p>Your scheduled skill exchange sessions.</p>
                        </div>
                    </div>

                    {upcomingSessions.length > 0 ? (
                        <div className="session-list">
                            {upcomingSessions.slice(0, 4).map((session) => (
                                <div
                                    className="session-item"
                                    key={session.id}
                                >
                                    <div className="session-date">
                                        {new Date(
                                            session.scheduled_at
                                        ).toLocaleDateString("en-GB", {
                                            day: "2-digit",
                                            month: "short",
                                        })}
                                    </div>

                                    <div>
                                        <strong>{session.topic}</strong>

                                        <span>
                                            {new Date(
                                                session.scheduled_at
                                            ).toLocaleTimeString([], {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="empty-state">
                            <p>You don't have any scheduled sessions.</p>
                        </div>
                    )}

                </div>

            </section>


            {/* Recent messages */}

            <section className="dashboard-card recent-messages">

                <div className="card-heading">
                    <div>
                        <h3>Recent Messages</h3>
                        <p>Your latest conversations.</p>
                    </div>

                    <span className="card-count">
                        {dashboardData.messages.length}
                    </span>
                </div>

                {recentMessages.length > 0 ? (
                    <div className="message-list">
                        {recentMessages.map((message) => (
                            <div
                                className="message-item"
                                key={message.id}
                            >
                                <div className="message-avatar">
                                    M
                                </div>

                                <div>
                                    <strong>
                                        {message.sender_name || "Student"}
                                    </strong>

                                    <p>{message.message}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="empty-state">
                        <p>Your recent messages will appear here.</p>
                    </div>
                )}

            </section>

        </div>
    );
}

export default Dashboard;