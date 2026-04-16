import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import IdentitySearch from "../components/IdentitySearch";
import CollectionEntry from "../components/CollectionEntry";
import PaymentBilling from "../components/PaymentBilling";
import StatementOverview from "../components/StatementOverview";

const OperatorDashboard = ({ farmers, entries, setEntries }) => {
  const [selectedFarmer, setSelectedFarmer] = useState(null);

  const handleSaveEntry = (entry) => {
    setEntries((prev) => {
      // Prevent duplicate if already exists (optimistic update race)
      const exists = prev.some((e) => e.id === entry.id);
      return exists ? prev : [entry, ...prev];
    });
  };

  return (
    <div
      className="relative min-h-[calc(100vh-58px)] p-3 sm:p-4 lg:p-5"
      style={{
        fontFamily: "'Sora', system-ui, sans-serif",
        background: "#F7F4EF",
      }}
    >
      {/* Dot grid texture */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage:
            "radial-gradient(circle, #DDD0BC 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          opacity: 0.35,
        }}
      />

      <div className="relative z-10">
        <AnimatePresence mode="wait">
          {!selectedFarmer ? (
            /* ── WELCOME / SEARCH STATE ── */
            <motion.div
              key="welcome"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.02, filter: "blur(3px)" }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)] max-w-sm mx-auto"
            >
              <IdentitySearch
                farmers={farmers}
                selectedFarmer={selectedFarmer}
                setSelectedFarmer={setSelectedFarmer}
                entries={entries}
              />
            </motion.div>
          ) : (
            /* ── ACTIVE DASHBOARD ── */
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, ease: "easeOut" }}
              className="flex flex-col gap-3 sm:gap-4"
            >
              <div
                className="flex flex-col lg:flex-row gap-3 sm:gap-4"
                style={{ minHeight: "calc(100vh - 100px)" }}
              >
                {/* LEFT: Search + Collection Entry */}
                <div className="w-full lg:w-[340px] xl:w-[360px] flex flex-col gap-3 sm:gap-4 shrink-0">
                  <IdentitySearch
                    farmers={farmers}
                    selectedFarmer={selectedFarmer}
                    setSelectedFarmer={setSelectedFarmer}
                    entries={entries}
                  />
                  <div className="flex-1" style={{ minHeight: 380 }}>
                    <CollectionEntry
                      selectedFarmer={selectedFarmer}
                      onSave={handleSaveEntry}
                    />
                  </div>
                </div>

                {/* RIGHT: Billing + Statement */}
                <div className="flex-1 flex flex-col gap-3 sm:gap-4 min-w-0">
                  <div className="flex-1" style={{ minHeight: 0 }}>
                    <PaymentBilling
                      selectedFarmer={selectedFarmer}
                      entries={entries}
                      setEntries={setEntries}
                    />
                  </div>
                  <div style={{ height: 170, minHeight: 150, flexShrink: 0 }}>
                    <StatementOverview
                      selectedFarmer={selectedFarmer}
                      entries={entries}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default OperatorDashboard;
