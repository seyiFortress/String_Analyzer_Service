import express from "express";
import {
  createAnalysedString,
  readWithNaturalLanguage,
  readAllStringsWithFilter,
  readSpecificString,
  deleteString,
} from "./user.controller.js";

const router = express.Router();

// Route to create the analysed string
router.route("/strings").post(createAnalysedString);

// Route to read specific string
router.route("/strings/:stringValue").get(readSpecificString);

// Route to read all strings with filters (query params accepted)
router.route("/strings").get(readAllStringsWithFilter);

// Route to read all strings with natural language filters (accepts ?query=...)
router.route("/strings/filter-by-natural-language").get(readWithNaturalLanguage);

// Route to delete specific string
router.route("/strings/:stringValue").delete(deleteString);

// export the router
export default router;
