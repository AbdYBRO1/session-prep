// Убирает из тестов правильные ответы и объяснения (то, что нельзя показывать до ответа)
export function hideTestAnswers(subjects) {
    return subjects.map((subject) => ({
        ...subject,
        testSets: subject.testSets.map((testSet) => ({
            ...testSet,
            questions: testSet.questions.map(({ explanation, ...question }) => ({
                ...question,
                options: question.options.map(({ isCorrect, ...option }) => option),
            })),
        })),
    }));
}

// Проверяет ответ студента: нужно выбрать ровно все правильные варианты
export function gradeAnswer(options, selectedIds) {
    const correctOptionIds = options.filter((o) => o.isCorrect).map((o) => o.id);
    const selected = new Set(selectedIds);
    const isCorrect =
        correctOptionIds.length > 0 &&
        selected.size === correctOptionIds.length &&
        correctOptionIds.every((id) => selected.has(id));
    return { isCorrect, correctOptionIds };
}