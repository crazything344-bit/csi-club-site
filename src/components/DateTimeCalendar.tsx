import React from "react";
import { Calendar as ReactDateRangeCalendar } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

function DateTimeCalendar({ selected, onSelect, mode }) { // Accept shadcn/ui props
  const handleSelect = (selection) => {
    const d = new Date(selection.selection.startDate); // Access the selected date from the selection object
    if (onSelect) {
      onSelect(d);
    }
  };

  const ranges = [{
    startDate: selected,
    endDate: selected,
    key: 'selection',
  }];

  return (
    <div style={styles.calContainer}>
      <div style={styles.calendarContainer}>
        <ReactDateRangeCalendar
          calendarClassName="dark-calendar"
          onChange={handleSelect}
          minDate={undefined} // Explicitly set to undefined
          ranges={ranges}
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
    backgroundColor: "#14171a",
    color: "#ffffff",
  },
  calendarContainer: {
    border: "1px solid #444",
    borderRadius: 10,
    boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
    overflow: "hidden",
  },
};

export { DateTimeCalendar };