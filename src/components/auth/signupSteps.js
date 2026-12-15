import { User, Phone, MapPin, CheckCircle } from 'lucide-react'

export const SIGNUP_STEPS = [
  { num: 1, title: 'Identité', subtitle: 'Nom, prénom et date de naissance', icon: User },
  { num: 2, title: 'Coordonnées', subtitle: 'Téléphone, email et mot de passe', icon: Phone },
  { num: 3, title: 'Localisation', subtitle: 'Département et commune au Bénin', icon: MapPin },
  { num: 4, title: 'Validation', subtitle: 'Vérification et conditions', icon: CheckCircle },
]
