export interface Preset {
  id: string;
  name: string;
  label: string;
  why: string;
  text: string;
}

export const PRESETS: Preset[] = [
  {
    id: "P1",
    name: "The Lighthouse",
    label: "Literary Prose",
    why: "Long-range subject-verb agreement — RNN fails badly here",
    text: `The lighthouse keeper had maintained his solitary vigil for thirty years, long enough to know that the sea, which people from the mainland imagined as a romantic expanse of freedom, was in truth a relentless machine of repetition and erosion. Each morning he wound the clockwork mechanism, polished the great lens until it blazed with captured light, and descended the spiral staircase to check the logbook entries his predecessor had begun in 1891. The entries spoke of ships, of storms, of the particular silence that settles over water just before a squall arrives. He had memorized every page. The knowledge gave him no comfort. What comforted him was the regularity of the beam, sweeping its appointed arc across dark water, indifferent to whether any vessel needed warning, performing its function regardless.`,
  },
  {
    id: "P2",
    name: "Python Code",
    label: "Code Patterns",
    why: "Structural patterns (indent, colon, def) — LSTM wins at structure",
    text: `def train_model(data, epochs=50, lr=0.01):
    model = Sequential()
    model.add(LSTM(128, input_shape=(seq_len, vocab_size)))
    model.add(Dense(vocab_size, activation='softmax'))
    optimizer = Adam(learning_rate=lr)
    model.compile(optimizer=optimizer, loss='categorical_crossentropy')
    for epoch in range(epochs):
        history = model.fit(data, epochs=1, batch_size=64)
        loss = history.history['loss'][0]
        if loss < 0.1:
            print(f"Converged at epoch {epoch}")
            break
    return model

def generate_text(model, seed, length=200, temperature=0.8):
    result = list(seed)
    for _ in range(length):
        x = encode_sequence(result[-seq_len:])
        preds = model.predict(x, verbose=0)[0]
        next_char = sample(preds, temperature)
        result.append(next_char)
    return ''.join(result)`,
  },
  {
    id: "P3",
    name: "Scientific Abstract",
    label: "Academic Text",
    why: "Technical vocabulary, nested clauses — GRU vs LSTM tradeoff visible",
    text: `Recurrent neural networks, while theoretically capable of learning long-range dependencies in sequential data, suffer from the vanishing gradient problem during backpropagation through time, wherein gradient signals decay exponentially as they propagate through many timesteps. Long short-term memory networks address this limitation through a gating mechanism comprising forget, input, and output gates operating on a persistent cell state, thereby creating an additive gradient highway that circumvents multiplicative decay. Gated recurrent units achieve comparable performance with reduced computational overhead by consolidating the cell state and hidden state into a unified representation governed by update and reset gates. Empirical evaluation across multiple sequence modeling benchmarks demonstrates that neither architecture universally dominates; selection depends critically on corpus characteristics, sequence length distribution, and available computational budget.`,
  },
  {
    id: "P4",
    name: "Song Lyrics",
    label: "Repetitive Verse",
    why: "Short-range patterns — RNN actually does OK here",
    text: `I've been walking down this road for so long
Trying to find my way back home
The stars above keep shining bright
And I will make it through the night

Oh carry me carry me home
Across the river and the stone
I hear the wind I hear the call
And I will rise I will not fall

The morning comes with golden light
The shadows fade the world feels right
I take a breath I take a step
I hold the ones I can't forget

Oh carry me carry me home
Across the river and the stone
Through every storm through every fall
I hear your voice above it all`,
  },
  {
    id: "P5",
    name: "News Article",
    label: "AP Journalism",
    why: "Factual, structured sentences — balanced comparison across all three",
    text: `Scientists at the research institute announced Tuesday that the newly developed algorithm reduces energy consumption by approximately 40 percent compared to existing methods, a breakthrough that could significantly accelerate the adoption of artificial intelligence in resource-constrained environments. The team, which has been working on the project for three years, published their findings in a peer-reviewed journal. The lead researcher said the approach draws on techniques from both classical optimization theory and modern machine learning. Industry analysts noted that the timing is significant given increasing regulatory pressure on technology companies to reduce their carbon footprint. Several major technology firms expressed interest in licensing the technology, though no agreements have been announced. The research was funded by a combination of government grants and private investment totaling twelve million dollars.`,
  },
];
