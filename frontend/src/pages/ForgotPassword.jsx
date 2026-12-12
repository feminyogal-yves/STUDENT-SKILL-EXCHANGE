import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import "./Auth.css";

function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");
        setLoading(true);

        try {
            const response = await api.post("password-reset/", {
                email,
            });

            setMessage(response.data.message);
        } catch (err) {
            setError(
                err.response?.data?.error ||
                "Unable to process your request. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">

                <div className="auth-brand">
                    <div className="auth-logo">S</div>
                    <span>STUDENT SKILL EXCHANGE</span>
                </div>

                <div className="auth-header">
                    <h1>Forgot Password?</h1>
                    <p>
                        Don't worry. Enter your registered email address
                        and we'll help you reset your password.
                    </p>
                </div>

                {message && (
                    <div className="auth-success">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="auth-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="auth-form-group">
                        <label htmlFor="email">
                            Email Address
                        </label>

                        <input
                            id="email"
                            type="email"
                            placeholder="Enter your registered email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>

                </form>

                <div className="auth-footer">
                    Remember your password?{" "}
                    <Link to="/login">Back to Login</Link>
                </div>

                <div className="auth-bottom-text">
                    Learn together. Grow together. Share your skills.
                </div>

            </div>
        </div>
    );
}

export default ForgotPassword;