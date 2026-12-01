import React from 'react';

/**
 * Reusable search + filter bar.
 * - searchTerm / onSearchChange: text search
 * - filterValue / onFilterChange / filterOptions: dropdown filter (optional)
 * - placeholder: search input placeholder
 */
function SearchfilterBar({
  searchTerm = '',
  onSearchChange,
  placeholder = 'Search...',
  filterValue = '',
  onFilterChange,
  filterOptions = [],
  filterLabel = 'All',
}) {
  return (
    <div className="searchfilter-bar">
      <div className="search-box">
        <span className="search-icon">&#128269;</span>
        <input
          type="text"
          className="search-input"
          value={searchTerm}
          onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
          placeholder={placeholder}
        />
      </div>

      {filterOptions.length > 0 && (
        <select
          className="filter-select"
          value={filterValue}
          onChange={(e) => onFilterChange && onFilterChange(e.target.value)}
        >
          <option value="">{filterLabel}</option>
          {filterOptions.map((option) => (
            <option key={option} value={option}>
              {String(option).replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

export default SearchfilterBar;