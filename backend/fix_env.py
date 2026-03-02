with open('.env', 'w', encoding='utf-8') as f:
    f.write('DATABASE_URL="postgresql://postgres:password@localhost:5432/aetherhire_dev"\n')
    f.write('JWT_SECRET="supersafesecretkey123"\n')
    f.write('GEMINI_API_KEY=""\n')
