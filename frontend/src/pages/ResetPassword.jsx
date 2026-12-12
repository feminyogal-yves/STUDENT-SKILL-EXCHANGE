import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import "./Auth.css";

function ResetPassword() {
    const { uid, token } = useParams();
    const navigate = useNavigate();

    console.log("RESET UID:", uid);
    console.log("RESET TOKEN:", token);
    console.log("TOKEN LENGTH:", token?.length);

    const [formData, setFormData] = useState({
        new_password: "",
        confirm_password: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        if (formData.new_password !== formData.confirm_password) {
            setError("Passwords do not match.");
            return;
        }

        if (formData.new_password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        setLoading(true);

        try {
            await api.post("password-reset/confirm/", {
                uid,
                token,
                new_password: formData.new_password,
                confirm_password: formData.confirm_password,
            });

            navigate("/login", {
                state: {
                    message: "Your password has been reset successfully. Please log in with your new password.",
                },
            });

        } catch (err) {
            const responseError = err.response?.data?.error;

            if (Array.isArray(responseError)) {
                setError(responseError.join(" "));
            } else {
                setError(
                    responseError ||
                    "Unable to reset your password. Please try again."
                );
            }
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
                    <h1>Reset Your Password</h1>
                    <p>
                        Create a new password for your student account.
                    </p>
                </div>

                {error && (
                    <div className="auth-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="auth-form-group">
                        <label htmlFor="new_password">
                            New Password
                        </label>

                        <div className="auth-password-wrapper">
                            <input
                                id="new_password"
                                type={showPassword ? "text" : "password"}
                                name="new_password"
                                placeholder="Enter your new password"
                                value={formData.new_password}
                                onChange={handleChange}
                                autoComplete="new-password"
                                minLength={8}
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() =>
                                    setShowPassword(!showPassword)
                                }
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>

                    <div className="auth-form-group">
                        <label htmlFor="confirm_password">
                            Confirm New Password
                        </label>

                        <div className="auth-password-wrapper">
                            <input
                                id="confirm_password"
                                type={showConfirmPassword ? "text" : "password"}
                                name="confirm_password"
                                placeholder="Confirm your new password"
                                value={formData.confirm_password}
                                onChange={handleChange}
                                autoComplete="new-password"
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() =>
                                    setShowConfirmPassword(!showConfirmPassword)
                                }
                            >
                                {showConfirmPassword ? "Hide" : "Show"}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="auth-button"
                        disabled={loading}
                    >
                        {loading ? "Resetting Password..." : "Reset Password"}
                    </button>

                </form>

                <div className="auth-footer">
                    Remember your password?{" "}
                    <Link to="/login">Sign in</Link>
                </div>

                <div className="auth-bottom-text">
                    Learn together. Grow together. Share your skills.
                </div>

            </div>
        </div>
    );
}

export default ResetPassword;