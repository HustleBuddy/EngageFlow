// Premium Custom Palette (HSL tailored)
export const DesignTokens = {
  colors: {
    background: "hsl(222.2, 84%, 4.9%)",       // Sleek Deep Dark Space
    card: "rgba(30, 41, 59, 0.4)",             // Glassmorphic Card
    cardBorder: "rgba(255, 255, 255, 0.08)",    // Border for subtle micro-shimmer
    primary: "hsl(263.4, 70%, 50.4%)",          // Active Glowing Violet
    primaryForeground: "hsl(210, 20%, 98%)",
    muted: "hsl(215.4, 16.3%, 56.9%)",          // Muted text
    success: "hsl(142.1, 70.6%, 45.3%)",        // Glowing Emerald
    warning: "hsl(47.9, 95.8%, 53.1%)",         // Amber warning
    destructive: "hsl(0, 84.2%, 60.2%)"         // Vibrant Ruby
  },
  animations: {
    transitionSmooth: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
    pulseSlow: "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite"
  },
  typography: {
    fontFamily: "Outfit, Inter, sans-serif",
    sizes: {
      title: "1.75rem",
      subtitle: "1.1rem",
      body: "0.95rem",
      caption: "0.8rem"
    }
  }
};

// CSS style configurations for beautiful glassmorphism elements
export const GlassStyles = {
  card: {
    background: DesignTokens.colors.card,
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: `1px solid ${DesignTokens.colors.cardBorder}`,
    borderRadius: "16px",
    boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.37)"
  },
  glowButton: {
    padding: "12px 24px",
    background: `linear-gradient(135deg, ${DesignTokens.colors.primary}, hsl(280, 80%, 60%))`,
    color: DesignTokens.colors.primaryForeground,
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "600",
    transition: DesignTokens.animations.transitionSmooth,
    boxShadow: `0 0 15px ${DesignTokens.colors.primary}55`
  }
};
