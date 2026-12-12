import { useEffect, useState } from "react";
import api from "../api/axios";
import "./Sessions.css";

function Sessions() {
    const [sessions, setSessions] = useState([]);
    const [acceptedRequests, setAcceptedRequests] = useState([]);

    const [activeTab, setActiveTab] = useState("scheduled");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showModal, setShowModal] = useState(false);

    const [formData, setFormData] = useState({
        exchangeRequest: "",
        topic: "",
        scheduled_at: "",
        duration_minutes: 60,
    });

    const fetchData = async () => {
        try {
            setLoading(true);
            setError("");

            const [sessionsResponse, requestsResponse, meResponse] =
                await Promise.all([
                    api.get("sessions/"),
                    api.get("exchange-requests/"),
                    api.get("me/"),
                ]);

            const normalize = (response) =>
                Array.isArray(response.data)
                    ? response.data
                    : response.data.results || [];

            setSessions(normalize(sessionsResponse));
            setAcceptedRequests(
                normalize(requestsResponse).filter(
                    (request) => request.status === "accepted"
                )
            );

            // Store the current user's profile ID for exchange orientation.
            const profileResponse = await api.get("profiles/");
            const profiles = normalize(profileResponse);

            const currentProfile = profiles.find(
                (profile) => profile.user === meResponse.data.id
            );

            setCurrentProfileId(currentProfile?.id || null);

        } catch (err) {
            console.error(err);
            setError("Unable to load sessions. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const [currentProfileId, setCurrentProfileId] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const scheduledSessions = sessions.filter(
        (session) => session.status === "scheduled"
    );

    const completedSessions = sessions.filter(
        (session) => session.status === "completed"
    );

    const cancelledSessions = sessions.filter(
        (session) => session.status === "cancelled"
    );

    const displayedSessions =
        activeTab === "scheduled"
            ? scheduledSessions
            : activeTab === "completed"
                ? completedSessions
                : cancelledSessions;

    const getOtherStudent = (request) => {
        return request.requester === currentProfileId
            ? request.recipient_name
            : request.requester_name;
    };

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSchedule = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        const request = acceptedRequests.find(
            (item) =>
                String(item.id) === formData.exchangeRequest
        );

        if (!request || !currentProfileId) {
            setError("Please select a valid accepted exchange.");
            return;
        }

        const isRequester = request.requester === currentProfileId;

        try {
            await api.post("sessions/", {
                peer: isRequester
                    ? request.recipient
                    : request.requester,

                offered_skill: isRequester
                    ? request.offered_skill
                    : request.wanted_skill,

                wanted_skill: isRequester
                    ? request.wanted_skill
                    : request.offered_skill,

                topic: formData.topic,

                scheduled_at: new Date(
                    formData.scheduled_at
                ).toISOString(),

                duration_minutes: Number(
                    formData.duration_minutes
                ),
            });

            setSuccess("Your session has been scheduled successfully!");

            setFormData({
                exchangeRequest: "",
                topic: "",
                scheduled_at: "",
                duration_minutes: 60,
            });

            setShowModal(false);

            await fetchData();

        } catch (err) {
            console.error(err);

            const responseErrors = err.response?.data;

            setError(
                typeof responseErrors === "object"
                    ? Object.values(responseErrors).flat().join(" ")
                    : "Unable to schedule the session."
            );
        }
    };

    const handleAction = async (id, action) => {
        setError("");
        setSuccess("");

        try {
            const response = await api.post(
                `sessions/${id}/${action}/`
            );

            setSuccess(
                response.data.message ||
                "Session updated successfully."
            );

            await fetchData();

        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.error ||
                err.response?.data?.detail ||
                "Unable to update session."
            );
        }
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString(undefined, {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    const formatTime = (date) => {
        return new Date(date).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    if (loading) {
        return (
            <div className="sessions-page">
                <p className="sessions-loading">
                    Loading sessions...
                </p>
            </div>
        );
    }

    return (
        <div className="sessions-page">

            <div className="sessions-header">
                <div>
                    <h1>My Sessions</h1>
                    <p>
                        Organize your learning activities
                        and manage your skill exchange sessions.
                    </p>
                </div>

                <button
                    className="schedule-session-button"
                    onClick={() => {
                        setError("");
                        setSuccess("");
                        setShowModal(true);
                    }}
                >
                    + Schedule Session
                </button>
            </div>

            <div className="session-statistics">

                <div className="session-stat-card">
                    <span>Scheduled</span>
                    <strong>{scheduledSessions.length}</strong>
                </div>

                <div className="session-stat-card">
                    <span>Completed</span>
                    <strong>{completedSessions.length}</strong>
                </div>

                <div className="session-stat-card">
                    <span>Cancelled</span>
                    <strong>{cancelledSessions.length}</strong>
                </div>

            </div>

            {error && (
                <div className="session-alert error">
                    {error}
                </div>
            )}

            {success && (
                <div className="session-alert success">
                    {success}
                </div>
            )}

            <div className="session-tabs">

                {["scheduled", "completed", "cancelled"].map(
                    (tab) => (
                        <button
                            key={tab}
                            className={
                                activeTab === tab ? "active" : ""
                            }
                            onClick={() => setActiveTab(tab)}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    )
                )}

            </div>

            {displayedSessions.length === 0 ? (

                <div className="sessions-empty">

                    <h3>No {activeTab} sessions</h3>

                    <p>
                        {activeTab === "scheduled"
                            ? "You don't have any scheduled learning sessions yet."
                            : `You don't have any ${activeTab} sessions.`}
                    </p>
                </div>

            ) : (

                <div className="sessions-list">

                    {displayedSessions.map((session) => (

                        <div className="session-card" key={session.id}>

                            <div className="session-card-header">

                                <div>
                                    <h3>{session.topic}</h3>

                                    <p>
                                        With {session.organizer === currentProfileId
                                            ? session.peer_name
                                            : session.organizer_name}
                                    </p>
                                </div>

                                <span className={`session-status ${session.status}`}>
                                    {session.status}
                                </span>

                            </div>

                            <div className="session-details">

                                <div>
                                    <small>Teaching</small>
                                    <strong>
                                        {session.offered_skill_name}
                                    </strong>
                                </div>

                                <span className="session-exchange-arrow">
                                    ⇄
                                </span>

                                <div>
                                    <small>Learning</small>
                                    <strong>
                                        {session.wanted_skill_name}
                                    </strong>
                                </div>

                            </div>

                            <div className="session-information">

                                <div>
                                    <small>Date</small>
                                    <strong>
                                        {formatDate(session.scheduled_at)}
                                    </strong>
                                </div>

                                <div>
                                    <small>Time</small>
                                    <strong>
                                        {formatTime(session.scheduled_at)}
                                    </strong>
                                </div>

                                <div>
                                    <small>Duration</small>
                                    <strong>
                                        {session.duration_minutes} minutes
                                    </strong>
                                </div>

                            </div>

                            <div className="session-card-footer">

                                <small>
                                    Session #{session.id}
                                </small>

                                {session.status === "scheduled" && (
                                    <div className="session-actions">

                                        <button
                                            className="complete-session-button"
                                            onClick={() =>
                                                handleAction(
                                                    session.id,
                                                    "complete"
                                                )
                                            }
                                        >
                                            Mark Completed
                                        </button>

                                        <button
                                            className="cancel-session-button"
                                            onClick={() =>
                                                handleAction(
                                                    session.id,
                                                    "cancel"
                                                )
                                            }
                                        >
                                            Cancel
                                        </button>

                                    </div>
                                )}

                            </div>

                        </div>

                    ))}

                </div>

            )}

            {showModal && (

                <div className="session-modal-overlay">

                    <div className="session-modal">

                        <div className="session-modal-header">
                            <div>
                                <h2>Schedule a Session</h2>
                                <p>
                                    Arrange a learning session
                                    with another student.
                                </p>
                            </div>

                            <button
                                className="session-modal-close"
                                onClick={() => setShowModal(false)}
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSchedule}>

                            <label>Accepted Exchange</label>

                            <select
                                name="exchangeRequest"
                                value={formData.exchangeRequest}
                                onChange={handleChange}
                                required
                            >
                                <option value="">
                                    Select an accepted exchange
                                </option>

                                {acceptedRequests.map((request) => (
                                    <option
                                        key={request.id}
                                        value={request.id}
                                    >
                                        {getOtherStudent(request)}
                                        {" — "}
                                        {request.offered_skill_name}
                                        {" / "}
                                        {request.wanted_skill_name}
                                    </option>
                                ))}

                            </select>

                            {acceptedRequests.length === 0 && (
                                <p className="no-accepted-exchanges">
                                    You need an accepted exchange request
                                    before scheduling a session.
                                </p>
                            )}

                            <label>Session Topic</label>

                            <input
                                type="text"
                                name="topic"
                                value={formData.topic}
                                onChange={handleChange}
                                placeholder="e.g. Introduction to Python"
                                required
                            />

                            <label>Date and Time</label>

                            <input
                                type="datetime-local"
                                name="scheduled_at"
                                value={formData.scheduled_at}
                                onChange={handleChange}
                                min={new Date(
                                    Date.now() -
                                    new Date().getTimezoneOffset() * 60000
                                ).toISOString().slice(0, 16)}
                                required
                            />

                            <label>Duration</label>

                            <select
                                name="duration_minutes"
                                value={formData.duration_minutes}
                                onChange={handleChange}
                            >
                                <option value="30">30 minutes</option>
                                <option value="60">1 hour</option>
                                <option value="90">1 hour 30 minutes</option>
                                <option value="120">2 hours</option>
                                <option value="180">3 hours</option>
                            </select>

                            <div className="session-modal-actions">

                                <button
                                    type="button"
                                    className="session-modal-cancel"
                                    onClick={() => setShowModal(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="session-modal-submit"
                                    disabled={acceptedRequests.length === 0}
                                >
                                    Schedule Session
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
}

export default Sessions;