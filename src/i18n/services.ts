import uk from '../../messages/services/uk.json';
import ru from '../../messages/services/ru.json';
import en from '../../messages/services/en.json';
import type {Locale} from './routing';

export const serviceMessages: Record<Locale, typeof uk> = {uk, ru, en};
