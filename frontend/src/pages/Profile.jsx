import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import "./Profile.css";

function Profile() {
    const { user, refreshUser } = useAuth();

    const [profile, setProfile] = useState({
        full_name: "",
        username: "",
        email: "",
        bio: "",
        profile_picture: null,
    });

    const [profileId, setProfileId] = useState(null);
    const [selectedImage, setSelectedImage] = useState(null);
    const [previewImage, setPreviewImage] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await api.get("profiles/");

                const profiles = Array.isArray(response.data)
                    ? response.data
                    : response.data.results || [];

                const currentProfile = profiles[0];

                if (currentProfile) {
                    setProfileId(currentProfile.id);

                    setProfile({
                        full_name: currentProfile.full_name || "",
                        username: currentProfile.username || "",
                        email: currentProfile.email || "",
                        bio: currentProfile.bio || "",
                        profile_picture:
                            currentProfile.profile_picture || null,
                    });

                    setPreviewImage(
                        currentProfile.profile_picture || ""
                    );
                }

            } catch (err) {
                console.error("Profile loading error:", err);
                setError("Unable to load your profile.");
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setProfile((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleImageChange = (event) => {
        const file = event.target.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must not exceed 5MB.");
            return;
        }

        setSelectedImage(file);
        setPreviewImage(URL.createObjectURL(file));
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const formData = new FormData();

            formData.append("full_name", profile.full_name);
            formData.append("bio", profile.bio);

            if (selectedImage) {
                formData.append("profile_picture", selectedImage);
            }

            await api.patch(
                `profiles/${profileId}/`,
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            await refreshUser();

            setSelectedImage(null);
            setSuccess("Your profile has been updated successfully!");

        } catch (err) {
            console.error("Profile update error:", err);

            const responseData = err.response?.data;

            if (responseData) {
                const firstError = Object.values(responseData)
                    .flat()
                    .find((message) => typeof message === "string");

                setError(firstError || "Unable to update your profile.");
            } else {
                setError("Something went wrong. Please try again.");
            }

        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="profile-loading">Loading profile...</div>;
    }

    if (!profileId) {
        return (
            <div className="profile-error">
                We couldn't find your student profile.
            </div>
        );
    }

    const initials = profile.full_name
        ? profile.full_name
            .split(" ")
            .map((name) => name[0])
            .join("")
            .substring(0, 2)
            .toUpperCase()
        : "ST";

    return (
        <div className="profile-page">

            <div className="profile-intro">
                <div>
                    <h1>My Profile</h1>
                    <p>
                        Manage your personal information and student profile.
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit}>

                <div className="profile-card">

                    <div className="profile-card-heading">
                        <h3>Personal Information</h3>
                        <p>Your information is visible to other students.</p>
                    </div>

                    <div className="profile-picture-section">

                        <div className="profile-picture">
                            {previewImage ? (
                                <img
                                    src={previewImage}
                                    alt="Profile"
                                />
                            ) : (
                                <span>{initials}</span>
                            )}
                        </div>

                        <div className="picture-controls">

                            <h4>Profile Picture</h4>

                            <p>
                                Upload a profile photo. Maximum size: 5MB.
                            </p>

                            <label
                                htmlFor="profile_picture"
                                className="upload-button"
                            >
                                Choose Image
                            </label>

                            <input
                                type="file"
                                id="profile_picture"
                                accept="image/*"
                                onChange={handleImageChange}
                                hidden
                            />

                        </div>

                    </div>

                    <div className="profile-form-grid">

                        <div className="profile-form-group">
                            <label>Full Name</label>

                            <input
                                type="text"
                                name="full_name"
                                value={profile.full_name}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="profile-form-group">
                            <label>Username</label>

                            <input
                                type="text"
                                value={profile.username}
                                disabled
                            />

                            <small>Username cannot be changed here.</small>
                        </div>

                        <div className="profile-form-group">
                            <label>Email Address</label>

                            <input
                                type="email"
                                value={profile.email}
                                disabled
                            />

                            <small>Email cannot be changed here.</small>
                        </div>

                        <div className="profile-form-group full-width">
                            <label>About Me</label>

                            <textarea
                                name="bio"
                                value={profile.bio}
                                onChange={handleChange}
                                placeholder="Tell other students a little about yourself..."
                                rows="5"
                                maxLength="500"
                            />

                            <small>
                                {profile.bio.length}/500 characters
                            </small>
                        </div>

                    </div>

                    {error && (
                        <div className="profile-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="profile-success">
                            {success}
                        </div>
                    )}

                    <div className="profile-actions">

                        <button
                            type="submit"
                            className="save-profile-button"
                            disabled={saving}
                        >
                            {saving ? "Saving..." : "Save Changes"}
                        </button>

                    </div>

                </div>

            </form>

        </div>
    );
}

export default Profile;