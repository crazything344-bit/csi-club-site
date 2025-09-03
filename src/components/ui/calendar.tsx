import React from "react";
import { Calendar as ReactDateRangeCalendar } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

function Calendar({ selected, onSelect, mode }) { // Accept shadcn/ui props
  const handleSelect = (date) => {
    if (onSelect) {
      onSelect(date);
    }
  };

  return (
    <div style={styles.calContainer}>
      <div style={styles.calendarContainer}>
        <ReactDateRangeCalendar
          calendarClassName="dark-calendar"
          date={selected}
          onChange={handleSelect}
          minDate={undefined}
        />
      </div>
    </div>
  );
}

const styles = {
  calContainer: {
    display: "flex",
    alignItems: "center",
    padding: 20,
    fontFamily: "Arial, sans-serif",
    backgroundColor: "#14171a", // Dark background from popover
    color: "#ffffff",
  },
  calendarContainer: {
    border: "1px solid #444",
    borderRadius: 10,
    boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
    overflow: "hidden",
  },
};

export { Calendar };