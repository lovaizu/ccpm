"""overnight's code: the command that adds works to a queue kept in a file, and runs the queue's
works through `claude -p`, up to the queue's count at once, apart from the session that starts it,
retrying each in the same conversation until it's done or its retries run out."""
