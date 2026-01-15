/**
 * Luxury UI Components Index
 * 
 * High-Frequency / Luxury Utility design system inspired by Linear, Raycast, and Arc.
 * All components are optimized for 60fps performance and respect accessibility standards.
 */

// Core Interactive Components
export { default as SpotlightBorder } from './SpotlightBorder';
export { default as MagneticButton } from './MagneticButton';
export { default as InputIsland } from './InputIsland';

// Layout & Animation Utilities
export {
  SharedLayoutWrapper,
  ExpandableCard,
  StaggeredList,
  PageTransition,
  LayoutGroupProvider,
} from './SharedLayout';

/**
 * Quick Usage Guide:
 * 
 * 1. SpotlightBorder - Cards with mouse-tracking glow
 *    <SpotlightBorder><Content /></SpotlightBorder>
 * 
 * 2. MagneticButton - Buttons that slide toward cursor
 *    <MagneticButton onClick={fn}>Click</MagneticButton>
 * 
 * 3. InputIsland - Morphing input with state transitions
 *    <InputIsland onSubmit={fn} placeholder="..." />
 * 
 * 4. SharedLayoutWrapper - Enables smooth morphing
 *    <SharedLayoutWrapper layoutId="unique-id"><Card /></SharedLayoutWrapper>
 * 
 * 5. PageTransition - Smooth page entry/exit
 *    <PageTransition><Page /></PageTransition>
 */
