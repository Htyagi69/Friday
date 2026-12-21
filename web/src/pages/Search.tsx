import { useState } from "react";

const suggestions = [
  {
    icon: "⌕",
    title: "Latest AI developments",
    description: "Explore recent AI news and breakthroughs",
  },
  {
    icon: "⌘",
    title: "Explain quantum computing",
    description: "Understand complex topics simply",
  },
  {
    icon: "◈",
    title: "Best programming resources",
    description: "Discover useful developer resources",
  },
];

export default function Search() {
  const [query, setQuery] = useState("");

  const handleSearch = () => {
    if (!query.trim()) return;

    console.log("Search query:", query);
    // Connect your search backend here later.
  };

  return (
    <main className="center-stage search-page">
      <div className="search-container">

        {/* Header */}
        <div className="search-heading">
          <div className="search-status">
            <span className="status-dot" />
            FRIDAY INTELLIGENCE SYSTEM
          </div>

          <h1>
            What are we <span>exploring?</span>
          </h1>

          <p>
            Search the web, discover information and explore ideas with Friday.
          </p>
        </div>

        {/* Search Box */}
        <div className="search-box">
          <span className="search-icon">⌕</span>

          <input
            type="text"
            placeholder="Ask anything or search the web..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch();
            }}
          />

          <button
            className="search-submit"
            onClick={handleSearch}
            disabled={!query.trim()}
          >
            <span>Search</span>
            <span>→</span>
          </button>
        </div>

        {/* Search suggestions */}
        <div className="suggestion-section">
          <div className="section-heading">
            <span>◈</span>
            <h3>TRY ASKING</h3>
          </div>

          <div className="suggestion-list">
            {suggestions.map((item) => (
              <button
                className="suggestion-card"
                key={item.title}
                onClick={() => setQuery(item.title)}
              >
                <div className="suggestion-icon">{item.icon}</div>

                <div className="suggestion-copy">
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                </div>

                <span className="suggestion-arrow">↗</span>
              </button>
            ))}
          </div>
        </div>

        {/* Bottom information */}
        <div className="search-footer">
          <span>◈ AI POWERED SEARCH</span>
          <span>● READY FOR YOUR QUERY</span>
        </div>

      </div>
    </main>
  );
}