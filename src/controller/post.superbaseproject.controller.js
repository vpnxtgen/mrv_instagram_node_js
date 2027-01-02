const dotenv = require('dotenv').config();
const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const { fetchAllLeads , leadAppWriteWrapper , insertLeadWrapper } = require('../utils/LeadUtils');
const { validateLeadData, validateProjectFields } = require('../utils/leadValidator');
const { errorHandler } = require('../middleware/errorHandler');
const { UploadSingleImageToS3Bucket } = require('./post.superbases3file.controller');



const InsertProjectToMRVDataBase = async (req, res, supabase, projectData) => {

    console.log('projectData***************',projectData);

    validationError = validateProjectFields(projectData);

     if (validationError) {
      return errorHandler(new Error(validationError), req, res, () => {});
    }

    const { error, data } = await supabase
        .from('projects')
        .insert(projectData)
        .select('id, name, site_no,title,image_url,owner,sequence,location')
        .single('id');

     if(error){
        return errorHandler(new Error(error.message), req, res, () => {});
    }

    res.status(201).json({
      success: true,
      Project : data.name
    });
}

const InsertProjectImages =  async (req, res, supabase, projectImageData) => {

    const {error, data} = await supabase
    .from('project_images')
    .insert(projectImageData)
    .select('id, file_name')

    if(error){
        return errorHandler(new Error(error.message), req, res, () => {});
    }

    res.status(201).json({
      success: true,
      Project : data.file_name
    });
}

const fetchProjectDetails = async (req, res , supabase) => {

    const { data, error } = await supabase
      .from('projects')
      .select('id, name, owner, site_no, image_url, location, title')
      .order('sequence', { ascending: true });

    if(error){
        return errorHandler(new Error(error.message), req, res, () => {});
    }

    res.status(201).json({
      success: true,
      Project : data
    });

}

module.exports = {  InsertProjectToMRVDataBase , InsertProjectImages , fetchProjectDetails};
