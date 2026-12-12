import { useEffect, useState } from "react";
import api from "../api/axios";
import "./Reviews.css";

function Reviews() {
    const [reviews, setReviews] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [currentProfileId, setCurrentProfileId] = useState(null);

    const [activeTab, setActiveTab] = useState("received");
    const [showReviewForm, setShowReviewForm] = useState(false);

    const [formData, setFormData] = useState({
        session: "",
        rating: 5,
        comment: "",
    });

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setError("");

            const [
                reviewsResponse,
                sessionsResponse,
                profileResponse,
            ] = await Promise.all([
                api.get("reviews/"),
                api.get("sessions/"),
                api.get("profiles/"),
            ]);

            const profile = profileResponse.data[0];

            setReviews(reviewsResponse.data);
            setSessions(sessionsResponse.data);
            setCurrentProfileId(profile?.id ?? null);

        } catch (err) {
            console.error("Reviews loading error:", err);
            setError("Unable to load reviews. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Reviews written by the logged-in student.
    const writtenReviews = reviews.filter(
        (review) => review.reviewer === currentProfileId
    );

    // Reviews received by the logged-in student.
    const receivedReviews = reviews.filter(
        (review) => review.reviewed_student === currentProfileId
    );

    // Calculate average rating received.
    const averageRating = receivedReviews.length > 0
        ? (
            receivedReviews.reduce(
                (total, review) => total + review.rating,
                0
            ) / receivedReviews.length
        ).toFixed(1)
        : "0.0";

    // Identify completed sessions that have not yet been reviewed
    // by the logged-in student.
    const eligibleSessions = sessions.filter((session) => {
        const isCompleted = session.status === "completed";

        const isParticipant =
            session.organizer === currentProfileId ||
            session.peer === currentProfileId;

        const alreadyReviewed = writtenReviews.some(
            (review) => review.session === session.id
        );

        return isCompleted && isParticipant && !alreadyReviewed;
    });

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const submitReview = async (e) => {
        e.preventDefault();

        if (!formData.session) {
            setError("Please select a completed session.");
            return;
        }

        if (!formData.comment.trim()) {
            setError("Please enter a review comment.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            await api.post("reviews/", {
                session: Number(formData.session),
                rating: Number(formData.rating),
                comment: formData.comment.trim(),
            });

            setSuccess("Your review has been submitted successfully.");

            setFormData({
                session: "",
                rating: 5,
                comment: "",
            });

            setShowReviewForm(false);

            await fetchData();

        } catch (err) {
            console.error("Review submission error:", err);

            const responseData = err.response?.data;

            setError(
                responseData?.session?.[0] ||
                responseData?.rating?.[0] ||
                responseData?.comment?.[0] ||
                responseData?.detail ||
                "Unable to submit your review. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const getOtherStudent = (session) => {
        if (session.organizer === currentProfileId) {
            return session.peer_name;
        }

        return session.organizer_name;
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString([], {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    const renderStars = (rating) => {
        return (
            <span className="review-stars">
                {"★".repeat(rating)}
                <span className="empty-stars">
                    {"★".repeat(5 - rating)}
                </span>
            </span>
        );
    };

    if (loading) {
        return (
            <div className="reviews-loading">
                Loading reviews...
            </div>
        );
    }

    return (
        <div className="reviews-page">

            {/* HEADER */}
            <div className="reviews-heading">
                <div>
                    <h1>Reviews</h1>
                    <p>
                        Discover feedback and share your learning experiences.
                    </p>
                </div>

                <button
                    className="write-review-button"
                    onClick={() => {
                        setShowReviewForm(!showReviewForm);
                        setError("");
                        setSuccess("");
                    }}
                    disabled={eligibleSessions.length === 0}
                >
                    + Write a Review
                </button>
            </div>

            {/* NOTIFICATIONS */}
            {error && (
                <div className="review-alert error">
                    {error}
                </div>
            )}

            {success && (
                <div className="review-alert success">
                    {success}
                </div>
            )}

            {/* STATISTICS */}
            <div className="review-stats">

                <div className="review-stat-card">
                    <div>
                        <h2>{averageRating}</h2>
                        <p>Average Rating</p>
                    </div>
                </div>

                <div className="review-stat-card">
                    <div>
                        <h2>{receivedReviews.length}</h2>
                        <p>Reviews Received</p>
                    </div>
                </div>

                <div className="review-stat-card">
                    <div>
                        <h2>{writtenReviews.length}</h2>
                        <p>Reviews Written</p>
                    </div>
                </div>

                <div className="review-stat-card">
                    <div>
                        <h2>{eligibleSessions.length}</h2>
                        <p>Sessions to Review</p>
                    </div>
                </div>

            </div>

            {/* REVIEW FORM */}
            {showReviewForm && (
                <div className="review-form-card">

                    <div className="review-form-heading">
                        <div>
                            <h2>Write a Review</h2>
                            <p>
                                Share your experience with another student.
                            </p>
                        </div>

                        <button
                            className="close-review-form"
                            onClick={() => setShowReviewForm(false)}
                        >
                            ×
                        </button>
                    </div>

                    {eligibleSessions.length === 0 ? (
                        <p>
                            You have no completed sessions available for review.
                        </p>
                    ) : (
                        <form onSubmit={submitReview}>

                            <div className="review-form-group">
                                <label>Select Completed Session</label>

                                <select
                                    name="session"
                                    value={formData.session}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">
                                        Choose a session
                                    </option>

                                    {eligibleSessions.map((session) => (
                                        <option
                                            key={session.id}
                                            value={session.id}
                                        >
                                            {getOtherStudent(session)} — {session.topic}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="review-form-group">
                                <label>Your Rating</label>

                                <div className="rating-selector">
                                    {[1, 2, 3, 4, 5].map((rating) => (
                                        <button
                                            key={rating}
                                            type="button"
                                            className={
                                                rating <= formData.rating
                                                    ? "rating-star selected"
                                                    : "rating-star"
                                            }
                                            onClick={() =>
                                                setFormData((previous) => ({
                                                    ...previous,
                                                    rating,
                                                }))
                                            }
                                        >
                                            ★
                                        </button>
                                    ))}

                                    <span>
                                        {formData.rating} out of 5
                                    </span>
                                </div>
                            </div>

                            <div className="review-form-group">
                                <label>Review Comment</label>

                                <textarea
                                    name="comment"
                                    rows="5"
                                    placeholder="Describe your experience..."
                                    value={formData.comment}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                className="submit-review-button"
                                disabled={submitting}
                            >
                                {submitting
                                    ? "Submitting..."
                                    : "Submit Review"}
                            </button>

                        </form>
                    )}

                </div>
            )}

            {/* TABS */}
            <div className="reviews-tabs">

                <button
                    className={activeTab === "received" ? "active" : ""}
                    onClick={() => setActiveTab("received")}
                >
                    Reviews Received ({receivedReviews.length})
                </button>

                <button
                    className={activeTab === "written" ? "active" : ""}
                    onClick={() => setActiveTab("written")}
                >
                    Reviews Written ({writtenReviews.length})
                </button>

            </div>

            {/* REVIEWS LIST */}
            <div className="reviews-list">

                {activeTab === "received" ? (
                    receivedReviews.length > 0 ? (
                        receivedReviews.map((review) => (
                            <div className="review-card" key={review.id}>

                                <div className="review-card-header">

                                    <div className="review-person">
                                        <div className="review-avatar">
                                            {review.reviewer_name
                                                ?.charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div>
                                            <h3>{review.reviewer_name}</h3>
                                            <p>
                                                Reviewed your learning session
                                            </p>
                                        </div>
                                    </div>

                                    <span className="review-date">
                                        {formatDate(review.created_at)}
                                    </span>

                                </div>

                                <div className="review-card-rating">
                                    {renderStars(review.rating)}
                                    <span>{review.rating}/5</span>
                                </div>

                                <p className="review-comment">
                                    {review.comment || "No comment provided."}
                                </p>

                            </div>
                        ))
                    ) : (
                        <div className="empty-reviews">
                            <h3>No reviews received yet</h3>
                            <p>
                                Reviews from other students will appear here.
                            </p>
                        </div>
                    )
                ) : (
                    writtenReviews.length > 0 ? (
                        writtenReviews.map((review) => (
                            <div className="review-card" key={review.id}>

                                <div className="review-card-header">

                                    <div className="review-person">
                                        <div className="review-avatar">
                                            {review.reviewed_student_name
                                                ?.charAt(0)
                                                .toUpperCase()}
                                        </div>

                                        <div>
                                            <h3>
                                                {review.reviewed_student_name}
                                            </h3>
                                            <p>
                                                You reviewed this student
                                            </p>
                                        </div>
                                    </div>

                                    <span className="review-date">
                                        {formatDate(review.created_at)}
                                    </span>

                                </div>

                                <div className="review-card-rating">
                                    {renderStars(review.rating)}
                                    <span>{review.rating}/5</span>
                                </div>

                                <p className="review-comment">
                                    {review.comment || "No comment provided."}
                                </p>

                            </div>
                        ))
                    ) : (
                        <div className="empty-reviews">
                            <h3>You haven't written any reviews</h3>
                            <p>
                                Complete a skill-exchange session and share
                                your experience.
                            </p>
                        </div>
                    )
                )}

            </div>

        </div>
    );
}

export default Reviews;