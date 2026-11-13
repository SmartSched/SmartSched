import type { ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { Add, AutoAwesomeOutlined, EventOutlined } from '@mui/icons-material';
import { Link } from 'react-router';
import { colors } from '../../../app/theme';

// #16 What an empty day (Today, or the planner's day or week) offers instead of a blank grid: add a block, link a
// calendar, or let Suggest a plan fit tasks in. `onAddBlock` opens the planner's form in place; without it the
// option goes to the planner. The calendar option is left out once a calendar is linked.

function Option({
  icon,
  title,
  body,
  to,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  to?: string;
  onClick?: () => void;
}) {
  const link = to ? { component: Link, to } : {};
  return (
    <ButtonBase
      {...link}
      onClick={(e) => {
        e.stopPropagation(); // the planner grid behind opens its own form on click
        onClick?.();
      }}
      sx={{
        flex: '1 1 180px',
        minWidth: 0,
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        gap: 1.5,
        p: 1.75,
        textAlign: 'left',
        borderRadius: '12px',
        border: `1px solid ${colors.grey200}`,
        backgroundColor: colors.surface,
        '&:hover': { borderColor: colors.accent200, backgroundColor: colors.accent100 },
        '&:focus-visible': { outline: `2px solid ${colors.accent600}`, outlineOffset: 2 },
      }}
    >
      <Box sx={{ color: colors.accent600, display: 'flex', mt: 0.25 }} aria-hidden>
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600, fontSize: 15, color: colors.textPrimary }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">
          {body}
        </Typography>
      </Box>
    </ButtonBase>
  );
}

export function GettingStarted({
  title,
  onAddBlock,
  calendarsLinked,
}: {
  title: string;
  onAddBlock?: () => void;
  calendarsLinked?: boolean | null;
}) {
  return (
    <Box sx={{ px: { xs: 0, sm: 1 }, pb: 2 }}>
      <Typography sx={{ fontWeight: 600, textAlign: 'center' }}>{title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mb: 2 }}>
        Where to start:
      </Typography>
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
        <Option
          icon={<Add />}
          title="Add a block"
          body="Classes, work, meals and other fixed times. A block can repeat every week."
          to={onAddBlock ? undefined : '/planner'}
          onClick={onAddBlock}
        />
        {!calendarsLinked && (
          <Option
            icon={<EventOutlined />}
            title="Link a calendar"
            body="Bring in events from Google Calendar or Outlook."
            to="/profile#linked-calendars"
          />
        )}
        <Option
          icon={<AutoAwesomeOutlined />}
          title="Suggest a plan"
          body="Fit your tasks into the free time around what's fixed."
          to="/schedule?suggest=1"
        />
      </Box>
    </Box>
  );
}
