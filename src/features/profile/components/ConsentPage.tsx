import { useState } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Alert,
  Link as MuiLink,
} from '@mui/material';
import { format } from 'date-fns';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../../app/lib/AuthContext';
import { useProfile } from '../../../app/lib/ProfileContext';
import { CONSENT_CONTACT_EMAIL, CONSENT_INTRO, CONSENT_SECTIONS, needsConsent } from '../../../app/lib/consent';
import { colors } from '../../../app/theme';

// #31 Shown before anything else after logging in, until the tester agrees to the current text. Once they
// have, the Profile page links back here to read it again.
export function ConsentPage() {
  const { signOut } = useAuth();
  const { profile, saveConsent } = useProfile();
  const navigate = useNavigate();
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const asking = needsConsent(profile);

  const handleAgree = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveConsent();
      navigate(profile?.survey ? '/' : '/survey', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again in a moment.');
      setSaving(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h5" component="h1" sx={{ color: colors.accent500 }}>
          Taking part in testing
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {!asking && profile?.consented_at
            ? `You agreed on ${format(new Date(profile.consented_at), 'MMMM d, yyyy')}.`
            : 'What SmartSched stores while you test it, how it is used, and how to remove it.'}
        </Typography>
      </Box>

      <Card>
        <CardContent sx={{ p: { xs: 2.5, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Typography variant="body1">{CONSENT_INTRO}</Typography>

          {CONSENT_SECTIONS.map((section) => (
            <Box key={section.heading}>
              <Typography variant="h6" component="h2" sx={{ mb: 0.5 }}>
                {section.heading}
              </Typography>
              <Box component="ul" sx={{ m: 0, pl: 3, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                {section.points.map((point) => (
                  <Typography component="li" variant="body2" key={point} sx={{ overflowWrap: 'anywhere' }}>
                    {point}
                  </Typography>
                ))}
              </Box>
            </Box>
          ))}

          <Box>
            <Typography variant="h6" component="h2" sx={{ mb: 0.5 }}>
              Questions
            </Typography>
            <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
              For any questions about testing or your data, contact us at{' '}
              <MuiLink href={`mailto:${CONSENT_CONTACT_EMAIL}`} sx={{ color: colors.accent600 }}>
                {CONSENT_CONTACT_EMAIL}
              </MuiLink>
              .
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {error && <Alert severity="error">{error}</Alert>}

      {asking ? (
        <Card>
          <CardContent sx={{ p: { xs: 2.5, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <FormControlLabel
              control={<Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />}
              label="I've read this and agree to take part."
            />
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button variant="contained" disabled={!agreed || saving} onClick={handleAgree}>
                Continue
              </Button>
              <Button
                onClick={async () => {
                  await signOut();
                  navigate('/auth');
                }}
                sx={{ color: colors.grey500 }}
              >
                Log out
              </Button>
            </Box>
          </CardContent>
        </Card>
      ) : (
        <Box>
          <Button component={Link} to="/profile" variant="outlined">
            Back to your profile
          </Button>
        </Box>
      )}
    </Box>
  );
}
