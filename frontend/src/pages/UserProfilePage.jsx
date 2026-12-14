import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { getUser, getUserSummaries } from "../api/users";
import useSession from "../hooks/useSession";
import StatusBar from "../components/StatusBar";
import SummaryCard from "../components/SummaryCard";
import Footer from "../components/Footer";
import "../styles/UserProfile.css";

export default function UserProfilePage() {
  const { id } = useParams();
  const { user } = useSession();
  const [userProfile, setUserProfile] = useState(null);
  const [summaries, setSummaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summaryError, setSummaryError] = useState(null);

  // Viewing another user's profile is enforced server-side (self or admin only).
  const profileIdToFetch = id || user?._id;

  useEffect(() => {
    if (!profileIdToFetch) {
      setError("No user ID provided or logged in to display a profile.");
      setLoading(false);
      return;
    }

    const fetchUserProfile = async () => {
      setLoading(true);
      setError(null);
      setSummaryError(null);

      try {
        setUserProfile(await getUser(profileIdToFetch));
      } catch (err) {
        console.error("Error fetching profile:", err);
        setError(
          err.response?.status === 403
            ? "You are not authorized to view this page."
            : getErrorMessage(err, "An unexpected error occurred.")
        );
        setLoading(false);
        return;
      }

      try {
        const data = await getUserSummaries(profileIdToFetch);
        setSummaries(data);
        if (data.length === 0) setSummaryError("No summary available");
      } catch (err) {
        console.error("Error fetching summaries:", err);
        setSummaryError("An unexpected error occurred while retrieving summary.");
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, [profileIdToFetch]);

  if (loading) {
    return <div className="user-profile-loading">Loading user profile...</div>;
  }

  if (error) {
    return <div className="user-profile-error">Error: {error}</div>;
  }

  if (!userProfile) {
    return (
      <div className="user-profile-no-data">
        No user profile data available.
      </div>
    );
  }

  return (
    <div>
    <div className="user-profile-container-main">
      <StatusBar />
      <div className="user-profile-container">
        <h2 className="user-profile-heading">User Profile</h2>
        <div className="user-profile-details">
          {userProfile.profilePicture && (
            <div className="user-profile-picture-container">
              <img
                src={userProfile.profilePicture}
                alt="Profile"
                className="user-profile-picture"
              />
            </div>
          )}
          <div>
            <p className="user-profile-item">
              <strong>Full Name:</strong> {userProfile.fullName}
            </p>
            <p className="user-profile-item">
              <strong>Username:</strong> {userProfile.userName}
            </p>
            <p className="user-profile-item">
              <strong>Email:</strong> {userProfile.email}
            </p>
            <p className="user-profile-item">
              <strong>Gender:</strong> {userProfile.gender}
            </p>
            <p className="user-profile-item">
              <strong>Date of Birth:</strong>{" "}
              {new Date(userProfile.dob).toLocaleDateString()}
            </p>
            <p className="user-profile-item">
              <strong>Registered On:</strong>{" "}
              {new Date(userProfile.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <div className="user-profile-history">
          <h2 className="user-profile-history-heading">History</h2>
          {summaryError && <div className="summary-error">{summaryError}</div>}
          {summaries.length > 0 && (
            <div className="user-profile-summaries">
              <h3 className="user-profile-summaries-found">Summaries Found:</h3>
              <div className="summary-cards-grid">
                {summaries.map((summary) => (
                  <SummaryCard key={summary._id} summary={summary} />
                ))}
              </div>
            </div>
          )}
          {summaries.length === 0 && !summaryError && (
            <p className="no-summaries-message">No summaries available yet.</p>
          )}
        </div>
      </div>
      </div>
      <Footer/>
    </div>
  );
}
