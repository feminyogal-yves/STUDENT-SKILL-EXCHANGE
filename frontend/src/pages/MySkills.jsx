import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import "./MySkills.css";

const categories = [
    "Programming",
    "Languages",
    "Design",
    "Business",
    "Music",
    "Photography",
    "Academic",
    "Other",
];

const proficiencyLevels = [
    "Beginner",
    "Intermediate",
    "Advanced",
    "Expert",
];

function MySkills() {
    const [skills, setSkills] = useState([]);
    const [activeTab, setActiveTab] = useState("offered");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [showForm, setShowForm] = useState(false);
    const [editingSkill, setEditingSkill] = useState(null);

    const [search, setSearch] = useState("");

    const [formData, setFormData] = useState({
        name: "",
        category: "Programming",
        description: "",
        skill_type: "offered",
        proficiency_level: "Beginner",
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Retrieve the student's skills.

    const fetchSkills = async () => {
        try {
            const response = await api.get("student-skills/");

            const data = Array.isArray(response.data)
                ? response.data
                : response.data.results || [];

            setSkills(data);

        } catch (err) {
            console.error("Unable to retrieve skills:", err);
            setError("Unable to load your skills.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSkills();
    }, []);

    // Filter skills according to the active tab.

    const displayedSkills = useMemo(() => {
        return skills.filter((item) => {
            const matchesTab = item.skill_type === activeTab;

            const matchesSearch =
                item.skill_name?.toLowerCase().includes(
                    search.toLowerCase()
                ) ||
                item.skill_category?.toLowerCase().includes(
                    search.toLowerCase()
                );

            return matchesTab && matchesSearch;
        });
    }, [skills, activeTab, search]);

    const offeredCount = skills.filter(
        (item) => item.skill_type === "offered"
    ).length;

    const wantedCount = skills.filter(
        (item) => item.skill_type === "wanted"
    ).length;

    // Update form fields.

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Open the form for adding a skill.

    const handleAddSkill = () => {
        setEditingSkill(null);

        setFormData({
            name: "",
            category: "Programming",
            description: "",
            skill_type: activeTab,
            proficiency_level:
                activeTab === "offered" ? "Beginner" : "",
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Open the form for editing an existing association.

    const handleEditSkill = (item) => {
        setEditingSkill(item);

        setFormData({
            name: item.skill_name || "",
            category: item.skill_category || "Other",
            description: "",
            skill_type: item.skill_type,
            proficiency_level: item.proficiency_level || "",
        });

        setError("");
        setSuccess("");
        setShowForm(true);
    };

    // Find an existing skill or create a new shared skill.

    const findOrCreateSkill = async () => {
        const name = formData.name.trim();

        if (!name) {
            throw new Error("Please enter a skill name.");
        }

        const response = await api.get("skills/", {
            params: {
                search: name,
                category: formData.category,
            },
        });

        const availableSkills = Array.isArray(response.data)
            ? response.data
            : response.data.results || [];

        const existingSkill = availableSkills.find(
            (skill) =>
                skill.name.trim().toLowerCase() ===
                    name.toLowerCase() &&
                skill.category.toLowerCase() ===
                    formData.category.toLowerCase()
        );

        if (existingSkill) {
            return existingSkill.id;
        }

        const newSkill = await api.post("skills/", {
            name,
            category: formData.category,
            description: formData.description,
        });

        return newSkill.data.id;
    };

    // Save a new or edited skill association.

    const handleSubmit = async (event) => {
        event.preventDefault();

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            if (editingSkill) {
                // If the name or category changed, associate
                // the student with the new or existing skill.

                const nameChanged =
                    formData.name.trim().toLowerCase() !==
                    editingSkill.skill_name?.toLowerCase();

                const categoryChanged =
                    formData.category.toLowerCase() !==
                    editingSkill.skill_category?.toLowerCase();

                const updateData = {
                    proficiency_level:
                        formData.skill_type === "offered"
                            ? formData.proficiency_level
                            : "",
                };

                if (nameChanged || categoryChanged) {
                    updateData.skill = await findOrCreateSkill();
                }

                await api.patch(
                    `student-skills/${editingSkill.id}/`,
                    updateData
                );

                setSuccess("Your skill has been updated.");

            } else {
                const skillId = await findOrCreateSkill();

                await api.post("student-skills/", {
                    skill: skillId,
                    skill_type: formData.skill_type,
                    proficiency_level:
                        formData.skill_type === "offered"
                            ? formData.proficiency_level
                            : "",
                });

                setSuccess("Your skill has been added successfully.");
            }

            await fetchSkills();

            setShowForm(false);
            setEditingSkill(null);

        } catch (err) {
            console.error("Skill saving error:", err);

            const responseData = err.response?.data;

            if (responseData) {
                const firstError = Object.values(responseData)
                    .flat()
                    .find((message) => typeof message === "string");

                setError(
                    firstError || "Unable to save your skill."
                );
            } else {
                setError(
                    err.message || "Something went wrong."
                );
            }

        } finally {
            setSaving(false);
        }
    };

    // Delete a skill association.

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to remove this skill from your profile?"
        );

        if (!confirmed) return;

        try {
            await api.delete(`student-skills/${id}/`);

            setSkills((previous) =>
                previous.filter((item) => item.id !== id)
            );

            setSuccess("Skill removed successfully.");

        } catch (err) {
            console.error("Skill deletion error:", err);
            setError("Unable to remove this skill.");
        }
    };

    return (
        <div className="my-skills-page">

            {/* Page heading */}

            <div className="skills-page-heading">

                <div>
                    <h1>My Skills</h1>

                    <p>
                        Share your knowledge and discover new things to learn.
                    </p>
                </div>

                <button
                    className="add-skill-button"
                    onClick={handleAddSkill}
                >
                    + Add a Skill
                </button>

            </div>


            {/* Statistics */}

            <div className="skills-summary">

                <div className="skills-summary-card">
              

                    <div>
                        <span>Skills Offered</span>
                        <h2>{offeredCount}</h2>
                    </div>
                </div>

                <div className="skills-summary-card">
                 

                    <div>
                        <span>Skills Wanted</span>
                        <h2>{wantedCount}</h2>
                    </div>
                </div>

                <div className="skills-summary-card">
            

                    <div>
                        <span>Total Skills</span>
                        <h2>{skills.length}</h2>
                    </div>
                </div>

            </div>


            {/* Success and error messages */}

            {error && (
                <div className="skills-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="skills-success">
                    {success}
                </div>
            )}


            {/* Tabs and search */}

            <div className="skills-toolbar">

                <div className="skills-tabs">

                    <button
                        className={
                            activeTab === "offered" ? "selected" : ""
                        }
                        onClick={() => {
                            setActiveTab("offered");
                            setSearch("");
                        }}
                    >
                        Skills I Offer ({offeredCount})
                    </button>

                    <button
                        className={
                            activeTab === "wanted" ? "selected" : ""
                        }
                        onClick={() => {
                            setActiveTab("wanted");
                            setSearch("");
                        }}
                    >
                        Skills I Want to Learn ({wantedCount})
                    </button>

                </div>

                <input
                    type="search"
                    className="skills-search"
                    placeholder="Search my skills..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />

            </div>


            {/* Skills list */}

            {loading ? (

                <div className="skills-empty">
                    Loading your skills...
                </div>

            ) : displayedSkills.length > 0 ? (

                <div className="skills-grid">

                    {displayedSkills.map((item) => (

                        <div className="my-skill-card" key={item.id}>

                            <div className="my-skill-card-top">

                                <div className="my-skill-icon">
                                    {item.skill_name?.charAt(0).toUpperCase() || "S"}
                                </div>

                                <span
                                    className={
                                        item.skill_type === "offered"
                                            ? "offered-label"
                                            : "wanted-label"
                                    }
                                >
                                    {item.skill_type === "offered"
                                        ? "Offering"
                                        : "Learning"}
                                </span>

                            </div>

                            <h3>{item.skill_name}</h3>

                            <p className="skill-category">
                                {item.skill_category}
                            </p>

                            {item.skill_type === "offered" && (
                                <div className="proficiency-display">
                                    <span>Proficiency</span>

                                    <strong>
                                        {item.proficiency_level || "Not specified"}
                                    </strong>
                                </div>
                            )}

                            <div className="my-skill-actions">

                                <button
                                    className="edit-skill-button"
                                    onClick={() => handleEditSkill(item)}
                                >
                                    Edit
                                </button>

                                <button
                                    className="delete-skill-button"
                                    onClick={() => handleDelete(item.id)}
                                >
                                    Remove
                                </button>

                            </div>

                        </div>

                    ))}

                </div>

            ) : (

                <div className="skills-empty">

                    

                    <h3>
                        {search
                            ? "No matching skills found"
                            : activeTab === "offered"
                                ? "You haven't added any offered skills yet"
                                : "You haven't added any wanted skills yet"}
                    </h3>

                    <p>
                        {search
                            ? "Try searching for something else."
                            : "Add a skill to get started with your skill exchange journey."}
                    </p>

                    {!search && (
                        <button
                            className="add-skill-button"
                            onClick={handleAddSkill}
                        >
                            + Add a Skill
                        </button>
                    )}

                </div>

            )}


            {/* Add/Edit modal */}

            {showForm && (

                <div className="skill-modal-overlay">

                    <div className="skill-modal">

                        <div className="skill-modal-heading">

                            <div>
                                <h2>
                                    {editingSkill
                                        ? "Edit Skill"
                                        : "Add a New Skill"}
                                </h2>

                                <p>
                                    Enter the details of your skill below.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="close-modal"
                                onClick={() => setShowForm(false)}
                            >
                                ×
                            </button>

                        </div>


                        <form onSubmit={handleSubmit}>

                            <div className="skill-form-group">

                                <label>Skill Name</label>

                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="e.g. Python, German, Photography"
                                    required
                                />

                            </div>


                            <div className="skill-form-group">

                                <label>Skill Category</label>

                                <select
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                >
                                    {categories.map((category) => (
                                        <option
                                            key={category}
                                            value={category}
                                        >
                                            {category}
                                        </option>
                                    ))}
                                </select>

                            </div>


                            {!editingSkill && (
                                <div className="skill-form-group">

                                    <label>Skill Type</label>

                                    <select
                                        name="skill_type"
                                        value={formData.skill_type}
                                        onChange={handleChange}
                                    >
                                        <option value="offered">
                                            I can teach this skill
                                        </option>

                                        <option value="wanted">
                                            I want to learn this skill
                                        </option>
                                    </select>

                                </div>
                            )}


                            {formData.skill_type === "offered" && (

                                <div className="skill-form-group">

                                    <label>Proficiency Level</label>

                                    <select
                                        name="proficiency_level"
                                        value={formData.proficiency_level}
                                        onChange={handleChange}
                                        required
                                    >
                                        {proficiencyLevels.map((level) => (
                                            <option
                                                key={level}
                                                value={level}
                                            >
                                                {level}
                                            </option>
                                        ))}
                                    </select>

                                </div>

                            )}


                            {!editingSkill && (
                                <div className="skill-form-group">

                                    <label>Description (Optional)</label>

                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        rows="3"
                                        placeholder="Briefly describe this skill..."
                                    />

                                </div>
                            )}


                            {error && (
                                <div className="skills-error">
                                    {error}
                                </div>
                            )}


                            <div className="skill-modal-actions">

                                <button
                                    type="button"
                                    className="cancel-skill-button"
                                    onClick={() => setShowForm(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="save-skill-button"
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : editingSkill
                                            ? "Update Skill"
                                            : "Add Skill"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
}

export default MySkills;