import { useEffect, useMemo, useRef, useState } from "react";
import api from "../api/axios";
import "./Messages.css";

function Messages() {
    const [messages, setMessages] = useState([]);
    const [students, setStudents] = useState([]);
    const [currentProfileId, setCurrentProfileId] = useState(null);
    const [selectedStudent, setSelectedStudent] = useState(null);

    const [newMessage, setNewMessage] = useState("");
    const [search, setSearch] = useState("");
    const [showNewMessage, setShowNewMessage] = useState(false);

    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");

    const messagesEndRef = useRef(null);

    const fetchData = async () => {
        try {
            setError("");

            const [messagesResponse, profileResponse, discoverResponse] =
                await Promise.all([
                    api.get("messages/"),
                    api.get("profiles/"),
                    api.get("student-skills/discover/"),
                ]);

            const profile = profileResponse.data[0];

            setCurrentProfileId(profile?.id ?? null);
            setMessages(messagesResponse.data);
            
            // Remove duplicate students from the discovery results.
            const uniqueStudents = [];

            discoverResponse.data.forEach((item) => {
                const alreadyExists = uniqueStudents.some(
                    (student) => student.id === item.student
                );

                if (!alreadyExists) {
                    uniqueStudents.push({
                        id: item.student,
                        name: item.student_name,
                    });
                }
            });

            setStudents(uniqueStudents);

        } catch (err) {
            console.error("Messages loading error:", err);
            setError("Unable to load messages. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Group messages by the other participant.
    const conversations = useMemo(() => {
        if (!currentProfileId) return [];

        const grouped = {};

        messages.forEach((message) => {
            const otherStudent =
                message.sender === currentProfileId
                    ? message.receiver
                    : message.sender;

            const otherName =
                message.sender === currentProfileId
                    ? message.receiver_name
                    : message.sender_name;

            if (!grouped[otherStudent]) {
                grouped[otherStudent] = {
                    id: otherStudent,
                    name: otherName,
                    messages: [],
                };
            }

            grouped[otherStudent].messages.push(message);
        });

        return Object.values(grouped).map((conversation) => {
            const sortedMessages = [...conversation.messages].sort(
                (a, b) =>
                    new Date(a.created_at) - new Date(b.created_at)
            );

            const lastMessage =
                sortedMessages[sortedMessages.length - 1];

            const unreadCount = sortedMessages.filter(
                (message) =>
                    message.receiver === currentProfileId &&
                    !message.is_read
            ).length;

            return {
                ...conversation,
                messages: sortedMessages,
                lastMessage,
                unreadCount,
            };
        }).sort(
            (a, b) =>
                new Date(b.lastMessage.created_at) -
                new Date(a.lastMessage.created_at)
        );
    }, [messages, currentProfileId]);

    const selectedConversation = conversations.find(
        (conversation) => conversation.id === selectedStudent?.id
    );

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    };

    useEffect(() => {
        scrollToBottom();
    }, [selectedConversation?.messages?.length]);

    const openConversation = async (student) => {
        setSelectedStudent(student);
        setShowNewMessage(false);

        const unreadMessages = messages.filter(
            (message) =>
                message.sender === student.id &&
                message.receiver === currentProfileId &&
                !message.is_read
        );

        // Mark received messages as read.
        try {
            await Promise.all(
                unreadMessages.map((message) =>
                    api.post(`messages/${message.id}/mark_read/`)
                )
            );

            if (unreadMessages.length > 0) {
                setMessages((previous) =>
                    previous.map((message) =>
                        unreadMessages.some(
                            (unread) => unread.id === message.id
                        )
                            ? { ...message, is_read: true }
                            : message
                    )
                );
            }
        } catch (err) {
            console.error("Unable to mark messages as read:", err);
        }
    };

    const sendMessage = async (e) => {
        e.preventDefault();

        if (!selectedStudent || !newMessage.trim()) return;

        try {
            setSending(true);
            setError("");

            const response = await api.post("messages/", {
                receiver: selectedStudent.id,
                message: newMessage.trim(),
            });

            setMessages((previous) => [
                ...previous,
                response.data,
            ]);

            setNewMessage("");

        } catch (err) {
            console.error("Message sending error:", err);
            setError(
                err.response?.data?.receiver?.[0] ||
                "Unable to send your message. Please try again."
            );
        } finally {
            setSending(false);
        }
    };

    const filteredConversations = conversations.filter(
        (conversation) =>
            conversation.name
                ?.toLowerCase()
                .includes(search.toLowerCase())
    );

    const filteredStudents = students.filter(
        (student) =>
            student.name
                ?.toLowerCase()
                .includes(search.toLowerCase())
    );

    const formatTime = (date) => {
        return new Date(date).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString([], {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    };

    if (loading) {
        return (
            <div className="messages-loading">
                Loading messages...
            </div>
        );
    }

    return (
        <div className="messages-page">

            <div className="messages-heading">
                <div>
                    <h1>Messages</h1>
                    <p>Connect and communicate with other students.</p>
                </div>

                <button
                    className="new-message-button"
                    onClick={() => {
                        setShowNewMessage(true);
                        setSelectedStudent(null);
                        setSearch("");
                    }}
                >
                    + New Message
                </button>
            </div>

            {error && (
                <div className="messages-error">
                    {error}
                </div>
            )}

            <div className="messages-container">

                {/* LEFT PANEL */}
                <div className="conversations-panel">

                    <div className="conversation-search">
                        <input
                            type="text"
                            placeholder="Search conversations..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    {showNewMessage ? (
                        <>
                            <div className="panel-title">
                                Select a student
                            </div>

                            {filteredStudents.length === 0 ? (
                                <div className="empty-conversations">
                                    No discoverable students found.
                                    Students need to have offered skills
                                    to appear here.
                                </div>
                            ) : (
                                filteredStudents.map((student) => (
                                    <button
                                        key={student.id}
                                        className="conversation-item"
                                        onClick={() =>
                                            openConversation(student)
                                        }
                                    >
                                        <div className="conversation-avatar">
                                            {student.name?.charAt(0).toUpperCase()}
                                        </div>

                                        <div className="conversation-info">
                                            <h4>{student.name}</h4>
                                            <p>Start a conversation</p>
                                        </div>
                                    </button>
                                ))
                            )}
                        </>
                    ) : (
                        <>
                            <div className="panel-title">
                                Conversations
                            </div>

                            {filteredConversations.length === 0 ? (
                                <div className="empty-conversations">
                                    <h3>No conversations yet</h3>
                                    <p>
                                        Start a conversation with another
                                        student.
                                    </p>
                                </div>
                            ) : (
                                filteredConversations.map((conversation) => (
                                    <button
                                        key={conversation.id}
                                        className={`conversation-item ${
                                            selectedStudent?.id === conversation.id
                                                ? "active"
                                                : ""
                                        }`}
                                        onClick={() =>
                                            openConversation({
                                                id: conversation.id,
                                                name: conversation.name,
                                            })
                                        }
                                    >
                                        <div className="conversation-avatar">
                                            {conversation.name?.charAt(0).toUpperCase()}
                                        </div>

                                        <div className="conversation-info">
                                            <div className="conversation-top">
                                                <h4>{conversation.name}</h4>

                                                {conversation.unreadCount > 0 && (
                                                    <span className="unread-badge">
                                                        {conversation.unreadCount}
                                                    </span>
                                                )}
                                            </div>

                                            <p className="last-message">
                                                {conversation.lastMessage.sender === currentProfileId
                                                    ? "You: "
                                                    : ""}
                                                {conversation.lastMessage.message}
                                            </p>
                                        </div>
                                    </button>
                                ))
                            )}
                        </>
                    )}

                </div>

                {/* RIGHT PANEL */}
                <div className="chat-panel">

                    {selectedStudent ? (
                        <>
                            <div className="chat-header">
                                <div className="conversation-avatar">
                                    {selectedStudent.name?.charAt(0).toUpperCase()}
                                </div>

                                <div>
                                    <h3>{selectedStudent.name}</h3>
                                    <p>Student Skill Exchange</p>
                                </div>
                            </div>

                            <div className="chat-messages">

                                {selectedConversation?.messages?.length > 0 ? (
                                    selectedConversation.messages.map(
                                        (message, index) => {
                                            const isSent =
                                                message.sender === currentProfileId;

                                            const previousMessage =
                                                selectedConversation.messages[index - 1];

                                            const showDate =
                                                !previousMessage ||
                                                new Date(message.created_at).toDateString() !==
                                                new Date(previousMessage.created_at).toDateString();

                                            return (
                                                <div key={message.id}>
                                                    {showDate && (
                                                        <div className="message-date">
                                                            {formatDate(message.created_at)}
                                                        </div>
                                                    )}

                                                    <div
                                                        className={`message-row ${
                                                            isSent ? "sent" : "received"
                                                        }`}
                                                    >
                                                        <div className="message-bubble">
                                                            <p>{message.message}</p>

                                                            <span>
                                                                {formatTime(message.created_at)}
                                                                {isSent && (
                                                                    <span className="message-status">
                                                                        {message.is_read
                                                                            ? " ✓✓"
                                                                            : " ✓"}
                                                                    </span>
                                                                )}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        }
                                    )
                                ) : (
                                    <div className="empty-chat">
                                        <h3>Start a conversation</h3>
                                        <p>
                                            Send your first message to{" "}
                                            {selectedStudent.name}.
                                        </p>
                                    </div>
                                )}

                                <div ref={messagesEndRef} />

                            </div>

                            <form
                                className="chat-input-area"
                                onSubmit={sendMessage}
                            >
                                <input
                                    type="text"
                                    placeholder="Type your message..."
                                    value={newMessage}
                                    onChange={(e) =>
                                        setNewMessage(e.target.value)
                                    }
                                />

                                <button
                                    type="submit"
                                    disabled={sending || !newMessage.trim()}
                                >
                                    {sending ? "Sending..." : "Send"}
                                </button>
                            </form>
                        </>
                    ) : (
                        <div className="no-chat-selected">

                            <h2>Your messages</h2>

                            <p>
                                Select a conversation or start a new
                                message to connect with another student.
                            </p>

                            <button
                                className="new-message-button"
                                onClick={() => {
                                    setShowNewMessage(true);
                                    setSearch("");
                                }}
                            >
                                Start a Conversation
                            </button>
                        </div>
                    )}

                </div>

            </div>
        </div>
    );
}

export default Messages;