import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import DoctorCard from "../components/DoctorCard";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Skeleton from "../components/ui/Skeleton";
import EmptyState from "../components/ui/EmptyState";

function FindDoctor({ doctors, loading, error }) {
    const navigate = useNavigate();
    const location = useLocation();
    const [search, setSearch] = useState("");

    const queryParams = new URLSearchParams(location.search);
    const specialty = queryParams.get("specialty");

    // Match the search text against name, specialization and qualification ("Dr." is ignored)
    const searchText = search.trim().toLowerCase().replace(/^dr\.?\s+/, "");
    const visibleDoctors = doctors.filter(doctor =>
        [doctor.user?.name, doctor.specialization, doctor.qualification]
            .some(value => value?.toLowerCase().includes(searchText))
    );

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <Input
                id="doctor-search"
                label="Search doctors"
                type="search"
                placeholder="Search by name, specialization or qualification"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />

            {specialty && (
                <div className="ms-alert ms-alert-success" style={{ justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span>🔍</span>
                        <span>
                            Showing recommended doctors for: <strong>{specialty}</strong>
                        </span>
                    </div>
                    <Button 
                        variant="secondary" 
                        onClick={() => navigate(location.pathname)}
                        style={{ height: "28px", padding: "0 10px", fontSize: "12px", border: "1px solid var(--success)" }}
                    >
                        Clear Filter
                    </Button>
                </div>
            )}

            {loading ? (
                <div className="doctor-directory-grid">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="ms-card" style={{ width: "300px", height: "180px", display: "flex", flexDirection: "column", gap: "12px" }}>
                            <Skeleton style={{ height: "20px", width: "70%" }} />
                            <Skeleton style={{ height: "14px", width: "50%" }} />
                            <Skeleton style={{ height: "14px", width: "40%" }} />
                            <Skeleton style={{ height: "36px", marginTop: "auto" }} />
                        </div>
                    ))}
                </div>
            ) : error ? (
                <div className="ms-alert ms-alert-danger">
                    <span>⚠</span> {error}
                </div>
            ) : visibleDoctors.length === 0 ? (
                <EmptyState 
                    title="No doctors found" 
                    description="There are currently no healthcare specialists matching your search filters."
                />
            ) : (
                <div className="doctor-directory-grid">
                    {visibleDoctors.map(doctor => (
                        <DoctorCard
                            key={doctor._id}
                            doctor={doctor}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export default FindDoctor;
