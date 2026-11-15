import { useState } from 'react';
import TextField, { TextFieldProps } from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { fieldSx } from './authStyles';

type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'variant'>;

/**
 * Password input with show/hide toggle and a Caps Lock hint.
 * Spread react-hook-form's `field` into it.
 */
function PasswordField(props: PasswordFieldProps) {
	const { helperText, onBlur, ...rest } = props;
	const [show, setShow] = useState(false);
	const [capsLock, setCapsLock] = useState(false);

	return (
		<TextField
			{...rest}
			sx={fieldSx}
			type={show ? 'text' : 'password'}
			variant="outlined"
			fullWidth
			helperText={helperText || (capsLock ? 'Caps Lock is on' : '')}
			onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
			onBlur={(e) => {
				setCapsLock(false);
				onBlur?.(e);
			}}
			slotProps={{
				input: {
					endAdornment: (
						<InputAdornment position="end">
							<IconButton
								onClick={() => setShow((v) => !v)}
								edge="end"
								sx={{ color: '#94a3b8' }}
								aria-label={show ? 'Hide password' : 'Show password'}
							>
								{show ? <VisibilityOff /> : <Visibility />}
							</IconButton>
						</InputAdornment>
					)
				}
			}}
		/>
	);
}

export default PasswordField;