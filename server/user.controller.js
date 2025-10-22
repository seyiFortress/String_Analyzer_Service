import "dotenv/config";
import axios from "axios";
import crypto from "crypto";
import { json } from "stream/consumers";
import { normalize } from "path";

const jsonServerUrl =
  process.env.JSON_SERVER_URL || "http://localhost:4001/strings";

/*
 ** Analyse string. **
 */
const analysedString = (value) => {
  const timestamp = new Date().toISOString();
  const sha256Hash = crypto.createHash("sha256").update(value).digest("hex");
  const normalisedValue = value.toLowerCase().replace(/\s+/g, "");
  const isPalindrome =
    normalisedValue === [...normalisedValue].reverse().join("");
  const uniqueCharacters = new Set(value).size;
  const wordCount = value.trim().split(/\s+/).length;
  const characterFrequencyMap = {};

  for (const char of value) {
    characterFrequencyMap[char] = (characterFrequencyMap[char] || 0) + 1;
  }

  return {
    id: sha256Hash,
    value,
    properties: {
      length: value.length,
      isPalindrome,
      uniqueCharacters,
      wordCount,
      sha256Hash,
      characterFrequencyMap,
    },
    timestamp,
  };
};

/*
 ** Log new string to JSON server. **
 */
const createAnalysedString = async (req, res) => {
  const { value } = req.body;

  if (value === undefined || value === null) {
    return res.status(400).send({ message: "missing 'value' field" });
  }

  if (typeof value !== "string") {
    return res
      .status(422)
      .send({ message: 'Invalid data type for "value" (must be string)' });
  }

  const analysedResult = analysedString(value);

  try {
    await axios.post(jsonServerUrl, analysedResult);
    // console.log("Analysed string saved:", analysedResult);
    return res.status(201).json(analysedResult);
  } catch (error) {
    return res
      .status(500)
      .send({ message: "Internal server error", error: error.message });
  }
};

const temp = () => {
  console
}

/*
 ** Filter out value(s) from JSON server. **
 */
const readAllStringsWithFilter = async (req, res) => {
  const { isPalindrome, minLength, maxLength, wordCount, containsCharacter } =
    req.query;
    console.log("Query Params:", req.query);

    temp()

  try {
    const serverResponse = await axios.get(jsonServerUrl);
    let results = Array.isArray(serverResponse.data) ? serverResponse.data : [];

    // Apply filters client-side (json-server supports some server-side filtering but keep it consistent here)
    if (isPalindrome !== undefined) {
      const boolVal = isPalindrome === "true" || isPalindrome === true;
      results = results.filter(
        (item) => Boolean(item.properties?.isPalindrome) === Boolean(boolVal)
      );
    }

    console.log(results)

    if (wordCount !== undefined) {
      const wc = parseInt(wordCount, 10);
      if (Number.isNaN(wc))
        return res.status(400).send({ message: "Invalid wordCount" });
      results = results.filter((item) => item.properties?.wordCount === wc);
    }

    if (containsCharacter !== undefined) {
      results = results.filter(
        (item) => item.value && item.value.includes(containsCharacter)
      );
    }

    if (minLength !== undefined) {
      const ml = parseInt(minLength, 10);
      if (Number.isNaN(ml))
        return res.status(400).send({ message: "Invalid minLength" });
      results = results.filter((item) => (item.properties?.length ?? 0) >= ml);
    }

    if (maxLength !== undefined) {
      const xl = parseInt(maxLength, 10);
      if (Number.isNaN(xl))
        return res.status(400).send({ message: "Invalid maxLength" });
      results = results.filter((item) => (item.properties?.length ?? 0) <= xl);
    }

    return res.status(200).json({
      data: results,
      count: results.length,
      filtersApplied: {
        ...(isPalindrome !== undefined && {
          isPalindrome: isPalindrome === "true",
        }),
        ...(minLength !== undefined && { minLength: parseInt(minLength, 10) }),
        ...(maxLength !== undefined && { maxLength: parseInt(maxLength, 10) }),
        ...(wordCount !== undefined && { wordCount: parseInt(wordCount, 10) }),
        ...(containsCharacter !== undefined && { containsCharacter }),
      },
    });
  } catch (error) {
    console.error("Error retrieving filtered strings:", error.message);
    return res
      .status(500)
      .send({ message: "Failed to retrieve filtered strings" });
  }
};

/*
 ** Retrieve a specific string from JSON server. **
 */
const readSpecificString = async (req, res) => {
  const { stringValue } = req.params;

  // detect if param looks like a SHA-256 hex id
  const isSha256Hex = /^[a-f0-9]{64}$/i.test(stringValue);

  try {
    let record;

    if (isSha256Hex) {
      // fetch by id
      const serverResponse = await axios.get(`${jsonServerUrl}/${stringValue}`);
      record = serverResponse.data;
    } else {
      // fetch by exact value -> array of matching values
      const serverResponse = await axios.get(
        `${jsonServerUrl}?value=${encodeURIComponent(stringValue)}`
      );
      const results = serverResponse.data;
      console.log(results);
      record =
        Array.isArray(results) && results.length > 0 ? results[0] : undefined;
    }

    if (!record) {
      return res
        .status(404)
        .send({ message: "String does not exist in the system" });
    }

    // normalize createdAt from record timestamp
    const createdAt = record.timestamp || record.createdAt || null;

    // build response object
    const responseObj = {
      id: record.id,
      value: record.value,
      properties: record.properties || {},
      createdAt,
    };

    return res.status(200).json(responseObj);
  } catch (error) {
    if (error.response && error.response.status === 404) {
      return res
        .status(404)
        .send({ message: "String does not exist in the system" });
    }
    console.error("Failed to retrieve string:", error.message);
    return res
      .status(500)
      .send({ error: "Failed to retrieve string from JSON server." });
  }
};

/*
 ** Interprete natural language queries into structured filter. **
 */
const parseNaturalLanguage = (query) => {
  const lower = String(query).toLowerCase();
  const filters = {};

  if (lower.includes("single word")) {
    filters.wordCount = 1;
  }
  if (lower.includes("palindromic")) {
    filters.isPalindrome = true;
  }
  if (lower.includes("longer than")) {
    const m = lower.match(/longer than (\d+)/);
    if (m) filters.minLength = parseInt(m[1], 10) + 1;
  }
  if (lower.includes("contain") && lower.includes("first vowel")) {
    filters.containsCharacter = "a"; // heuristic
  }
  if (lower.includes("containing the letter")) {
    const m = lower.match(/letter (\w)/);
    if (m) filters.containsCharacter = m[1];
  }
  return filters;
};

const readWithNaturalLanguage = async (req, res) => {
  const { query } = req.query;
  if (!query || typeof query !== "string") {
    return res
      .status(400)
      .send({ error: "Unable to parse natural language query" });
  }
  console.log(query);
  const parsedFilters = parseNaturalLanguage(query);
  if (Object.keys(parsedFilters).length === 0) {
    return res
      .status(422)
      .send({ error: "Query parsed but resulted in conflicting filters" });
  }

  try {
    const serverResponse = await axios.get(jsonServerUrl);
    let results = serverResponse.data;

    if (parsedFilters.containsCharacter !== undefined) {
      results = results.filter((result) =>
        result.value.includes(parsedFilters.containsCharacter)
      );
    }
    if (parsedFilters.minLength !== undefined) {
      results = results.filter(
        (result) => result.properties.length >= parsedFilters.minLength
      );
    }
    if (parsedFilters.isPalindrome !== undefined) {
      results = results.filter(
        (result) =>
          result.properties.isPalindrome === parsedFilters.isPalindrome
      );
    }
    if (parsedFilters.wordCount !== undefined) {
      results = results.filter(
        (result) => result.properties.wordCount === parsedFilters.wordCount
      );
    }

    return res.status(200).json({
      data: results,
      count: results.length,
      interpretedQuery: {
        original: query,
        parsedFilters: parsedFilters,
      },
    });
  } catch (error) {
    console.error("Failed to query JSON server:", error.message);
    return res
      .status(500)
      .send({ error: "Failed to retrieve data from JSON server." });
  }
};

/*
 ** Delete endpoint using JSON server. **
 */
const deleteString = async (req, res) => {
  const { stringValue } = req.params;

  try {
    // find string by value
    const serverResponse = await axios.get(
      `${jsonServerUrl}?value=${encodeURIComponent(stringValue)}`
    );
    const matchingString = Array.isArray(serverResponse.data)
      ? serverResponse.data.find((item) => item.value === stringValue)
      : undefined;

    if (!matchingString) {
      return res
        .status(404)
        .send({ message: "String does not exist in the system." });
    }

    // delete string by id
    await axios.delete(`${jsonServerUrl}/${matchingString.id}`);
    return res.status(204).send();
  } catch (error) {
    console.error("Failed to delete string:", error.message);
    return res
      .status(500)
      .send({ error: "Failed to delete string from JSON server." });
  }
};

export {
  createAnalysedString,
  readWithNaturalLanguage,
  readAllStringsWithFilter,
  readSpecificString,
  deleteString,
};
