/** Shared type and layout styles for the landing page. */
import styled, { css } from 'styled-components';

/** Display style: the app's own display face (Inter Tight), set tight and heavy. */
export const display = css`
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.02;
`;

export const Block = styled.section`
  position: relative;
  scroll-margin-top: 56px;
  padding: 72px 0;
  ${({ theme }) => theme.media.md} {
    padding: 120px 0;
  }
`;

export const Wrap = styled.div`
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 20px;
  ${({ theme }) => theme.media.sm} {
    padding: 0 32px;
  }
`;

export const H2 = styled.h2`
  ${display}
  font-size: clamp(34px, 9vw, 68px);
  text-wrap: balance;
`;

export const Lede = styled.p`
  font-size: clamp(16px, 2vw, 19px);
  line-height: 1.5;
  max-width: 46ch;
  text-wrap: pretty;
`;

/** Honest label for a drawn scene or worked figure. */
export const Note = styled.p`
  font-size: 13px;
  line-height: 1.45;
  max-width: 60ch;
`;

/** Pill link/button on any surface. */
export const pill = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 22px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  border: 1.5px solid currentColor;
  font-size: 15px;
  font-weight: 750;
  text-align: center;
  cursor: pointer;
  transition: transform 160ms ${({ theme }) => theme.motion.easeOut};
  &:active {
    transform: scale(0.96);
  }
  @media (hover: hover) {
    &:hover {
      transform: translateY(-2px);
    }
  }
`;
