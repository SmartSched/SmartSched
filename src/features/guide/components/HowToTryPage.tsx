import type { ReactNode } from 'react';
import { Box, Button, Card, CardContent, Link as MuiLink, Typography } from '@mui/material';
import { Link } from 'react-router';
import { useAuth } from '../../../app/lib/AuthContext';
import { colors } from '../../../app/theme';
import { FEEDBACK_FORM_URL } from '../../../shared/components/FeedbackButton';

// #17 One page for peer testers: the steps to try the app end to end. Open to everyone at /how-to-try, so the
// link can be sent before someone has an account.

const InApp = ({ to, children }: { to: string; children: ReactNode }) => (
  <MuiLink component={Link} to={to} sx={{ color: colors.accent600 }}>
    {children}
  </MuiLink>
);

const STEPS: { title: string; body: ReactNode }[] = [
  {
    title: 'Log in',
    body: (
      <>
        Sign up with an email you can check, or <InApp to="/auth">log in</InApp> if you already have an account. You can
        use a made-up name.
      </>
    ),
  },
  {
    title: 'Read the testing agreement',
    body: 'The first page explains what the app stores, how it is used, and how to delete it. Tick the box to go on. You can read it again from your Profile later.',
  },
  {
    title: 'Answer the survey',
    body: 'A few questions about what is fixed in your week, when you focus best, how long you like to work at a time, and how much sleep you need. The planner starts from these answers. You can change them from your Profile.',
  },
  {
    title: 'Put your week in the planner',
    body: (
      <>
        On <InApp to="/planner">Planner</InApp>, click an empty time or Add block for classes, work and other fixed
        things. A block can repeat every week. If your classes are already in Google Calendar or Outlook, you can link
        it from your <InApp to="/profile">Profile</InApp> instead.
      </>
    ),
  },
  {
    title: 'Add some tasks',
    body: (
      <>
        On <InApp to="/schedule">Tasks</InApp>, choose Add task for real assignments, readings or projects. Give each
        one a due date and a rough guess of how long it will take. A guess is fine.
      </>
    ),
  },
  {
    title: 'Suggest a plan',
    body: "On Tasks, Suggest a plan shows up to three ways to fit the tasks around your week. You can take out any session you don't want, then choose one. The sessions appear in the planner, where you can drag or delete them. The first plan can take a minute while the planner starts up.",
  },
  {
    title: 'Check things off',
    body: (
      <>
        When you finish a task, tick it on <InApp to="/">Today</InApp> or Tasks and say roughly how long it took. That
        helps the planner judge future estimates.
      </>
    ),
  },
  {
    title: 'Reflect at the end of the day',
    body: (
      <>
        <InApp to="/reflection">Reflect</InApp> asks for four ratings: productivity, mood, energy and sleep, with bed
        and wake times if you want to add them. Skipping a day is fine.
      </>
    ),
  },
  {
    title: 'Tell us what you think',
    body: (
      <>
        The Feedback button in the bottom-right corner opens a short form (or use{' '}
        <MuiLink href={FEEDBACK_FORM_URL} target="_blank" rel="noopener noreferrer" sx={{ color: colors.accent600 }}>
          this link
        </MuiLink>
        ). What confused you or got in the way is as useful as what worked.
      </>
    ),
  },
];

export function HowToTryPage() {
  const { user } = useAuth();

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h5" component="h1" sx={{ color: colors.accent500 }}>
          How to try SmartSched
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Thanks for testing. These steps take you through the whole app once. Use your real week where you can, and
          leave out anything you'd rather not share.
        </Typography>
      </Box>

      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Box
            component="ol"
            sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 2.5 }}
          >
            {STEPS.map((step, i) => (
              <Box component="li" key={step.title} sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                <Box
                  aria-hidden
                  sx={{
                    flexShrink: 0,
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    display: 'grid',
                    placeItems: 'center',
                    backgroundColor: colors.accent100,
                    color: colors.accent800,
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {i + 1}
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" component="h2" sx={{ fontSize: 17, lineHeight: 1.4 }}>
                    {step.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                    {step.body}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>

      <Typography variant="body2" color="text.secondary">
        You can delete your account and everything in it from your Profile at any time.
      </Typography>

      <Box>
        <Button component={Link} to={user ? '/' : '/auth'} variant="contained">
          {user ? 'Go to Today' : 'Log in to start'}
        </Button>
      </Box>
    </Box>
  );
}
