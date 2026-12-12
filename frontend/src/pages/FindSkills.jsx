import { useEffect, useState } from "react";
import api from "../api/axios";
import "./FindSkills.css";

const categories = [
    "All Categories",
    "Programming",
    "Languages",
    "Design",
    "Business",
    "Music",
    "Photography",
    "Academic",
    "Other",
];

function FindSkills() {
    const [skills, setSkills] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("All Categories");

    const fetchSkills = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("student-skills/discover/", {
                params: {
                    search: search,
                    category:
                        category === "All Categories" ? "" : category,
                },
            });

            const data = Array.isArray(response.data)
                ? response.data
                : response.data.results || [];

            setSkills(data);
        } catch (err) {
            console.error("Error fetching skills:", err);
            setError("Unable to load available skills. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const delay = setTimeout(() => {
            fetchSkills();
        }, 300);

        return () => clearTimeout(delay);
    }, [search, category]);

    return (
        <div className="find-skills-page">

            <div className="find-skills-header">
                <div>
                    <h1>Find Skills</h1>
                    <p>
                        Discover skills offered by other students
                        and find your next learning opportunity.
                    </p>
                </div>

                <div className="skills-count">
                    <span>{skills.length}</span>
                    <small>Available skills</small>
                </div>
            </div>

            <div className="find-skills-filters">

                <div className="skill-search">
                    <span>⌕</span>

                    <input
                        type="text"
                        placeholder="Search skills or students..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                >
                    {categories.map((item) => (
                        <option key={item} value={item}>
                            {item}
                        </option>
                    ))}
                </select>

            </div>

            {loading ? (
                <div className="find-skills-message">
                    Loading available skills...
                </div>
            ) : error ? (
                <div className="find-skills-message error">
                    {error}
                    <button onClick={fetchSkills}>Try Again</button>
                </div>
            ) : skills.length === 0 ? (
                <div className="find-skills-empty">

                    <h3>No skills found</h3>

                    <p>
                        There are currently no matching skills offered
                        by other students.
                    </p>

                    <button
                        onClick={() => {
                            setSearch("");
                            setCategory("All Categories");
                        }}
                    >
                        Clear Filters
                    </button>
                </div>
            ) : (
                <div className="find-skills-grid">

                    {skills.map((item) => (
                        <div className="find-skill-card" key={item.id}>

                            <div className="find-skill-card-top">
                                <span className="skill-category">
                                    {item.skill_category}
                                </span>

                                <span className="skill-type">
                                    Offered
                                </span>
                            </div>

                            <h3>{item.skill_name}</h3>

                            <p className="skill-description">
                                {item.skill_description ||
                                    "Connect with this student to learn more about this skill."}
                            </p>

                            <div className="skill-proficiency">
                                <span>Proficiency</span>
                                <strong>
                                    {item.proficiency_level || "Not specified"}
                                </strong>
                            </div>

                            <div className="skill-student">
                                <div className="student-avatar">
                                    {(item.student_name || "S")
                                        .charAt(0)
                                        .toUpperCase()}
                                </div>

                                <div>
                                    <strong>
                                        {item.student_name || "Student"}
                                    </strong>
                                    <small>Skill provider</small>
                                </div>
                            </div>

                            <button
                                className="view-skill-button"
                                onClick={() =>
                                    alert(
                                        `You selected ${item.skill_name}. Exchange requests will be added in the next step.`
                                    )
                                }
                            >
                                View Skill
                            </button>

                        </div>
                    ))}

                </div>
            )}

        </div>
    );
}

export default FindSkills;