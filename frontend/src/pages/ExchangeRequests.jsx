import { useEffect, useState } from "react";
import api from "../api/axios";
import "./ExchangeRequests.css";

function ExchangeRequests() {
    const [requests, setRequests] = useState([]);
    const [mySkills, setMySkills] = useState([]);
    const [availableSkills, setAvailableSkills] = useState([]);

    const [activeTab, setActiveTab] = useState("incoming");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showModal, setShowModal] = useState(false);

    const [formData, setFormData] = useState({
        selectedSkill: "",
        offeredSkill: "",
        message: "",
    });

    const fetchData = async () => {
        try {
            setLoading(true);
            setError("");

            const [requestsResponse, mySkillsResponse, discoverResponse] =
                await Promise.all([
                    api.get("exchange-requests/"),
                    api.get("student-skills/"),
                    api.get("student-skills/discover/"),
                ]);

            const normalize = (response) =>
                Array.isArray(response.data)
                    ? response.data
                    : response.data.results || [];

            setRequests(normalize(requestsResponse));
            setMySkills(normalize(mySkillsResponse));
            setAvailableSkills(normalize(discoverResponse));

        } catch (err) {
            console.error(err);
            setError("Unable to load exchange requests. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const incomingRequests = requests.filter(
        (request) => request.recipient_name
    );

    const outgoingRequests = requests.filter(
        (request) => request.requester_name
    );

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        const selectedSkill = availableSkills.find(
            (skill) => String(skill.id) === formData.selectedSkill
        );

        if (!selectedSkill) {
            setError("Please select a skill you want to learn.");
            return;
        }

        if (!formData.offeredSkill) {
            setError("Please select a skill you can offer in exchange.");
            return;
        }

        try {
            await api.post("exchange-requests/", {
                recipient: selectedSkill.student,
                offered_skill: Number(formData.offeredSkill),
                wanted_skill: selectedSkill.skill,
                message: formData.message,
            });

            setSuccess("Your exchange request has been sent successfully!");

            setFormData({
                selectedSkill: "",
                offeredSkill: "",
                message: "",
            });

            setShowModal(false);

            await fetchData();

        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.detail ||
                "Unable to send exchange request. Please try again."
            );
        }
    };

    const handleAction = async (id, action) => {
        setError("");
        setSuccess("");

        try {
            const response = await api.post(
                `exchange-requests/${id}/${action}/`
            );

            setSuccess(
                response.data.message ||
                "Request updated successfully."
            );

            await fetchData();

        } catch (err) {
            console.error(err);

            setError(
                err.response?.data?.error ||
                err.response?.data?.detail ||
                "Unable to update this request."
            );
        }
    };

    const getStatusClass = (status) => {
        return status?.toLowerCase() || "pending";
    };

    const displayedRequests =
        activeTab === "incoming"
            ? incomingRequests
            : outgoingRequests;

    if (loading) {
        return (
            <div className="exchange-page">
                <p className="exchange-loading">
                    Loading exchange requests...
                </p>
            </div>
        );
    }

    return (
        <div className="exchange-page">

            <div className="exchange-header">

                <div>
                    <h1>Exchange Requests</h1>
                    <p>
                        Manage your skill exchange opportunities
                        and connect with other students.
                    </p>
                </div>

                <button
                    className="new-exchange-button"
                    onClick={() => {
                        setError("");
                        setSuccess("");
                        setShowModal(true);
                    }}
                >
                    + New Request
                </button>

            </div>

            {error && (
                <div className="exchange-alert error">
                    {error}
                </div>
            )}

            {success && (
                <div className="exchange-alert success">
                    {success}
                </div>
            )}

            <div className="exchange-tabs">

                <button
                    className={activeTab === "incoming" ? "active" : ""}
                    onClick={() => setActiveTab("incoming")}
                >
                    Incoming
                    <span>{incomingRequests.length}</span>
                </button>

                <button
                    className={activeTab === "outgoing" ? "active" : ""}
                    onClick={() => setActiveTab("outgoing")}
                >
                    Outgoing
                    <span>{outgoingRequests.length}</span>
                </button>

            </div>

            {displayedRequests.length === 0 ? (

                <div className="exchange-empty">

                    <h3>No {activeTab} requests</h3>

                    <p>
                        {activeTab === "incoming"
                            ? "You haven't received any exchange requests yet."
                            : "You haven't sent any exchange requests yet."}
                    </p>

                </div>

            ) : (

                <div className="exchange-list">

                    {displayedRequests.map((request) => (

                        <div className="exchange-card" key={request.id}>

                            <div className="exchange-card-header">

                                <div>
                                    <h3>
                                        {activeTab === "incoming"
                                            ? request.requester_name
                                            : request.recipient_name}
                                    </h3>

                                    <small>
                                        {activeTab === "incoming"
                                            ? "Student requesting an exchange"
                                            : "Student receiving your request"}
                                    </small>
                                </div>

                                <span
                                    className={`exchange-status ${getStatusClass(
                                        request.status
                                    )}`}
                                >
                                    {request.status}
                                </span>

                            </div>

                            <div className="exchange-skills">

                                <div>
                                    <small>Offering</small>
                                    <strong>
                                        {request.offered_skill_name}
                                    </strong>
                                </div>

                                <span className="exchange-arrow">⇄</span>

                                <div>
                                    <small>Wants to learn</small>
                                    <strong>
                                        {request.wanted_skill_name}
                                    </strong>
                                </div>

                            </div>

                            {request.message && (
                                <div className="exchange-message">
                                    <small>Message</small>
                                    <p>{request.message}</p>
                                </div>
                            )}

                            <div className="exchange-card-footer">

                                <small>
                                    {new Date(
                                        request.created_at
                                    ).toLocaleDateString()}
                                </small>

                                <div className="exchange-actions">

                                    {activeTab === "incoming" &&
                                        request.status === "pending" && (
                                            <>
                                                <button
                                                    className="accept-button"
                                                    onClick={() =>
                                                        handleAction(
                                                            request.id,
                                                            "accept"
                                                        )
                                                    }
                                                >
                                                    Accept
                                                </button>

                                                <button
                                                    className="reject-button"
                                                    onClick={() =>
                                                        handleAction(
                                                            request.id,
                                                            "reject"
                                                        )
                                                    }
                                                >
                                                    Reject
                                                </button>
                                            </>
                                        )}

                                    {activeTab === "outgoing" &&
                                        request.status === "pending" && (
                                            <button
                                                className="cancel-button"
                                                onClick={() =>
                                                    handleAction(
                                                        request.id,
                                                        "cancel"
                                                    )
                                                }
                                            >
                                                Cancel Request
                                            </button>
                                        )}

                                </div>

                            </div>

                        </div>

                    ))}

                </div>

            )}

            {showModal && (

                <div className="exchange-modal-overlay">

                    <div className="exchange-modal">

                        <div className="exchange-modal-header">

                            <div>
                                <h2>New Exchange Request</h2>
                                <p>
                                    Propose a skill exchange with another student.
                                </p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={() => setShowModal(false)}
                            >
                                ×
                            </button>

                        </div>

                        <form onSubmit={handleSubmit}>

                            <label>
                                Skill you want to learn
                            </label>

                            <select
                                name="selectedSkill"
                                value={formData.selectedSkill}
                                onChange={handleChange}
                                required
                            >
                                <option value="">
                                    Select an available skill
                                </option>

                                {availableSkills.map((skill) => (
                                    <option
                                        key={skill.id}
                                        value={skill.id}
                                    >
                                        {skill.skill_name} — {skill.student_name}
                                    </option>
                                ))}

                            </select>

                            <label>
                                Skill you can offer in exchange
                            </label>

                            <select
                                name="offeredSkill"
                                value={formData.offeredSkill}
                                onChange={handleChange}
                                required
                            >
                                <option value="">
                                    Select one of your offered skills
                                </option>

                                {mySkills
                                    .filter(
                                        (skill) =>
                                            skill.skill_type === "offered"
                                    )
                                    .map((skill) => (
                                        <option
                                            key={skill.id}
                                            value={skill.skill}
                                        >
                                            {skill.skill_name}
                                        </option>
                                    ))}

                            </select>

                            <label>
                                Message (optional)
                            </label>

                            <textarea
                                name="message"
                                value={formData.message}
                                onChange={handleChange}
                                placeholder="Introduce yourself and explain what you would like to exchange..."
                                rows="4"
                            />

                            <div className="exchange-modal-actions">

                                <button
                                    type="button"
                                    className="modal-cancel"
                                    onClick={() => setShowModal(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="modal-submit"
                                >
                                    Send Request
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
}

export default ExchangeRequests;